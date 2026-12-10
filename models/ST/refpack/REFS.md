# ST reference pack

Science Theatres, University of Calgary (completed 1970, McMillan Long & Associates; UCalgary
facilities page). Lecture-theatre building enclosed by Mathematical Sciences (N and NW),
Biological Sciences (E, skybridge `BR_BI_ST`), Social Sciences (S) and Science A (SW).

Marks: **[seen]** visible in a listed photo, **[lidar]** NRCan HRDEM 1 m (2020), **[sat]** Esri
World Imagery, **[plan]** UCalgary floor plans in `plans/`, **[inferred]** deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4976776
(51.0796186, -114.1269431). z = 0 = floor 01 = deck of the elevated walkway from MS, 1110.7 m ASL
(`data/terrain.json` base 1.4 + 1109.3). LiDAR heights convert as z = (height over its datum
1106.09 m) - 4.6.

## Sources and dates

All view-only (`../refs/view_only/`, gitignored); full list with URLs in `../refs/SOURCES.md`.
No free-licence exterior photo of ST exists (searched Commons, Flickr, KartaView in the earlier
pass; the Commons files named after ST are interiors).

| File | Source | Date | Shows |
|---|---|---|---|
| sv_nw_140.png, sv_nw_se.png, sv_nw_s.png, sv_nw_185.png, sv_p8_s.png | Google Maps photo spheres by UC Geospatial, on the walkway between MS and ST | Jul 2026 | N-wing theatre N face, glazed link to MS, low N wing |
| sv_n_s.png | same contributor, N of the N wing | Jul 2026 | low N wing behind trees |
| sv_ee_w.png, sv_ee_sw.png, sv_e2_w.png, sv_se.png | same contributor, E and SE of ST | Jun-Jul 2026 | BR_BI_ST skybridge, SS; ST hidden by trees |
| vo_drone_full.jpg / vo_drone.jpg (crop) | UCalgary facilities page hero drone panorama | 2020 | roofs and E side from about 100 m up |
| sat/mosaic.jpg | Esri World Imagery z19, 3x3 tiles | undated | roof shapes, skylights, upstands (leans ~0.25 m per m height to the W) |
| lidar.npz, lidar_heights.txt, lidar.png | `lidar_heights.py` (NRCan HRDEM 2020) | 2020 | all heights |

Street View: Google car coverage does not reach ST; the UC Geospatial spheres do. Their GPS is
loose: the walkway sphere tagged (-18.7, 43.9) only matches from (-19, 52), and the W-side
spheres open indoors.

## Massing (model)

| Part | Outline | z (m) | Mark |
|---|---|---|---|
| Podium | OSM ring minus N wing and S box | roof 4.9, parapet 5.4, walls from -5.5 | roof [lidar 4.9-5.0], gravel [sat] |
| Theatre lobes | LiDAR z = 6 contour (two lobes, E notch down to the podium) | walls from 3.0; roof plane 7.83 - 0.047x - 0.01y (8.6 W edge to 6.8 E edge), 0.6 upstand | [lidar] fit rms 0.2 m; shape [sat, drone] |
| Lobe dividers | two parallel upstands, x -1.5 to 11, y 8-11 | 0.6 over the roof | [sat, drone] |
| Skylight box | 8.4 x 3.6 m at (-5.6, 14), axis -64 deg | clerestory 7.7-9.85, metal roof to 10.15 | [sat, drone], top [lidar 10.2] |
| N wing | OSM ring N of y 28-30 | roof 3.0, parapet 3.5 | [lidar 2.8-3.6] |
| N-wing theatre | W part of the N wing (x -11.9 to 2) | roof plane 9.21 - 0.27x - 0.119y (8.6 at the NW corner to 4.5 at x 2) | [lidar] rms 0.5 m, slope [seen SV] |
| S box | OSM bulge x -2 to 19, y -33 to -19 | eaves 5.6, hip to 7.2 | [lidar 6.3-7.3], hip [drone] |
| Pyramid skylight | 4.8 m square at (-48.5, 3), 30 deg | curb 0.4, rise 1.4 | [sat] (position corrected for lean) |
| Roof vent | 1.3 m at (-31, 11) | 0.8 | [sat] |

Grade [lidar]: walkway deck z 0 (N); ground W -5.0 (service road), S -4 to -2, E -3.2, under the
walkway and N of the N wing -3.5. Walls run down to z -5.5 everywhere.

## Facades

| Face | Model | Mark |
|---|---|---|
| All walls | khaki exposed-aggregate concrete (`cf_aggregate`, tinted) | colour and texture [seen SV] |
| N, glazed link to MS (x -22 to -11, y 28.8) | dark glass with bronze mullions z -0.3 to 2.7, dark ribbed fascia 2.7-3.9, concrete above | [seen SV Jul 2026] |
| N-wing theatre N face | raked top rising W, deep full-height slot near the NW corner | [seen SV]; rounded top corner not modelled |
| Low N wing W face | row of dark windows under a concrete fascia, between piers | [seen SV]; N and E faces copied [inferred] |
| N lobe NE corner | dark glazed band under the upstand | [seen drone], height [inferred] |
| W, SW, S, E podium walls | blank concrete | [inferred]: never seen at ground level |
| N podium W of x -22 | party wall with MS | [lidar, sat] |

## Plans (`plans/`)

`data/ST.json` floors 01 and B1: 01 outline/OSM IoU 0.91. B1 lies at the lower grade W, S, E
(about z -4.5), so B1 is a partly exposed storey there [inferred from lidar grade]. Corridor 103Z
on the 01 plan is the BI skybridge (modelled as `BR_BI_ST`, not here).

## Known gaps

- W, S and E elevations are unknown: no openings, loading doors or entrances modelled there.
- Lobe roofs are one plane; the real roofs are faceted (ridge lines in sat and drone).
- Rounded parapet corners and curved upstands are drawn as straight segments.
- Second pyramid skylight seen in the drone near MS not placed.

## Entrances (ak.entrance)

Source: OSM entrance nodes (data/osm_paths.json) within ~30 m of the footprint; eye-level Street View
(UC Geospatial, Jun-Jul 2026, view-only, `refs/view_only/SHOTS.md`). Cameras: renders/ent_N, ent_link,
ent_E, ent_S and view-only vo_sv_Edoor, vo_sv_Sdoor (`MK_GROUND=-3.5 MK_CAMS=...`).
Retagged 2026-12-10: [seen sv Jun-Jul 2026] = matched to the photo.

| Where | OSM tags | Position | Look |
|---|---|---|---|
| N-wing theatre N face, slot (u 1.25-1.55 from (-8.67, 39.72)) | entrance=yes, door=hinged, level 0 | [seen sv Jul 2026] slot | [seen sv Jul 2026] ~0.3 m dark slit, full height. No door modelled: foot hidden by shrubs, existence [inferred] unconfirmed |
| Glazed MS link, W end (z -0.3) | entrance=yes | [inferred] | glazing [seen sv Jul 2026]: ~2 m dark panes, pale concrete piers, dark brown fascia. Door pair [inferred]: leaves not visible |
| E podium, 1.4 m facet at (20.4, -13.2), grade -3.2 | entrance=yes, door=double, level 0 | [seen sv Jun 2026] | [seen sv Jun 2026] deep recess (0.9 m), two square pale columns, ~1 m parapet in front, dark glazed bays. Leaf count [inferred] (not visible); deck overhang belongs to BR_BI_ST |
| S box, 1.5 m facet at (7.2, -32.0), grade -3.0 | entrance=yes, access=permissive, level 0 | [seen sv Jun 2026] | [seen sv Jun 2026] grey steel pair, small vision panels (size est.), shallow recess, no transom, no canopy, no steps |

Skipped: node (16.4, -29.5) access=private, nodes (-28.1, -47.9) and (-48.8, -57.9) (no outdoor pano),
service trapdoor (19.3, -56.6).

## Facade colour and rhythm (compared Jun-Jul 2026)

Walls: bush-hammered aggregate, warm grey-tan [seen sv], tint reduced from khaki. Link: dark brown
fascia, pale concrete piers [seen sv]. Low N wing: ~8 bays dark band under flat fascia, pale piers
[seen sv_Nfac]. S face: convex curved wall in the photo, modelled as straight facets [inferred
simplification]. W, E and S walls elsewhere [inferred] blank.

## Still [inferred]

N slot door; link door pair; E door leaf count; vision-panel size; W/S/E blank walls; low N wing N
and E faces; all unseen OSM doors.
