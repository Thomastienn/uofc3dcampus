# URC reference pack

University Research Centre (URC), 3535 Research Road NW, University Innovation Quarter (ex
Research Park), University of Calgary. The UCalgary Research Park map (view only, see
`../refs/SOURCES.md`) labels this building "URC". It is the former **Esso / Imperial Oil Research
Centre**, built by CANA in 1990: an office wing and a lab wing joined by full-height covered atria.

Marks: **[seen]** = visible in a listed photo or the aerial. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/23647430
(51.0849647, -114.1359765). z = 0 is the floor of storey 01, about the N grade.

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

## Massing

| Item | Value | Mark |
|---|---|---|
| Main block | OSM ring minus S annex and SW shed, 4 storeys | [plan] F02-F04 + [seen] |
| Floor lines | F1 0, F2 5.0, F3 9.0, F4 13.2, roof 18.5, parapet top 19.7 | [seen] photo fit + City data; ±0.5 m |
| N face | 4 segments stepping S going E: y 51 (x -51..-21), 45.8 (-21..20.6), 38.9 (20.6..44.5), 33.4 (44.5..68) | [seen] photo + OSM |
| N glazing | sloped glazing 5.4-6 m deep along each N segment, 1.6 m at the wall to 0.4 m | [seen] aerials; height [inferred] |
| Entrance | glazed vestibule x 9.4..14, y 44..49.5, 11.5 m, in a red frame to 12 m; glazed walkway x 10..16 to y 65 at 3.8 m; red arches at y 57 and 62.5 to 6 m | [seen] photo + Bing; arch shape simplified (photo: gabled tops) |
| W red portal | full-height red frame round the W atrium end, y 29..38, top 20.5 m | [seen] photo + aerial |
| E red portal | same, y 11..20 | [seen] aerials only; E face itself [inferred] |
| Atrium roofs | 4 glazed strips 0.8 m above the roof, positions from Bing | [seen] aerial |
| Raised roof blocks | R1 x 12.5..41, y 3..15, top 22.0; R2 x 41..65, y -6..7.5, top 22.0; R3 x -48..-21, y 14..24.5, top 21.0 | [seen] aerial shadows + City rooftop max; heights ±1 m, cladding [inferred] |
| Roof plant | 5 louvred boxes, tops 21.0-22.7 | [seen] aerial; heights [inferred] except R1 plant (City max) |
| S annex | 1 storey, 5.0 m + 0.8 m parapet | [plan] F01 + aerial; height [inferred] |
| SW shed | 1 storey, 4.5 m | OSM + aerial; height and cladding [inferred] |

## Facades

- N face: white precast, storeys 1-3 `ribbon_window`, storey 4 `precast_punched_60`, a solid band
  and white parapet [seen].
- W face: N part as the N face, red portal [seen]. S of the portal [inferred].
- S and E faces: same treatment [inferred]. The lab-side S face may have fewer windows.
- S annex walls `ribbon_window`, shed grey precast [inferred].
- Ground slope [seen in City data, not modelled]: the S service yard is about 4.4 m below the
  N grade, so the S walls of the annex and the main block probably expose part of B1 there. No
  photo of the S side was found.
- Not modelled: chamfered parapet corners and the white piers that rise above the parapet at
  segment joins [seen], the dark glazed stair slot at the NW corner [seen], flagpoles.
