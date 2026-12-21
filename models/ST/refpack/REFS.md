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
| sv_Sfac, sv_Sdoor, sv_E, sv_Edoor, sv_Eface, sv_Eporch (.png) | UC Geospatial spheres S and SE of ST | Jun 2026 | S box, link to SS, porch, E and SE faces |
| sv_NE, sv_Nfac, sv_Wwing, sv_Nslot, sv_Link, sv_Linkdoor (.png) | UC Geospatial spheres N of ST | Jul 2026 | low N wing, N theatre, glazed link |
| aerial_2025.jpg, aerial_2026.jpg | City of Calgary orthophoto; EagleView Pictometry | summer 2025; Sep 2026 | the whole roof |
| lidar.npz, lidar_heights.txt, lidar.png | `lidar_heights.py` (NRCan HRDEM 2020) | 2020 | all heights |

Street View: Google car coverage does not reach ST; the UC Geospatial spheres do. Their GPS is
loose (3-6 m): the cameras in `build.py` VIEWS were fitted to building corners. The W-side spheres
open indoors; viewpoints E and W of ST have no imagery (tried 2026-12-21).

## Massing (model, redone 2026-12-21)

| Part | Outline | z (m) | Mark |
|---|---|---|---|
| Podium | OSM ring | roof 4.9, parapet 5.4, walls from -5.5 | roof [lidar 4.9-5.0], gravel [seen aerial 2025, 2026] |
| Theatre lobes | two lobes with a deep gutter between them, open to the E | roof plane 7.83 - 0.047x - 0.01y, 0.6 upstand | outline [seen aerial 2025] on the lidar position, plane [lidar] rms 0.2 m |
| N-lobe skylight | 9 x 4 m lean-to, ridge on its E side | 8.6 to 10.1 | plan [seen aerial 2025], ridge [lidar 10.2] |
| Low N wing | OSM ring N of y 30 | roof 3.0, parapet 3.5 | [lidar 2.8-3.6] |
| N-wing theatre | rounded quad, x -11.9 to -0.4 | roof plane 6.0 - 0.46x - 0.077y | [lidar] rms 0.04 m, plan [seen aerial 2025] |
| S box | rounded five-sided block, 12 x 10 m | roof plane 12.9 - 0.277x + 0.1165y, 0.5 upstand: top 7.9 (W) to 4.8 (E) | [lidar], top edge [seen sv_Sfac Jun 2026], plan [seen aerial 2025] |
| Two skylights W | truncated pyramids at (-50, 4) and (-31, -30) | rise 1.9 and 2.3 | plan [seen aerial Sep 2026], height [lidar] |
| Vent, roof dividers, paver strips | as built | 0.8, 0.2, 0.06 | plan [seen aerial 2025, 2026], heights [inferred] |
| Roof glazing N theatre to N lobe | 3 x 4 m | top 4.2 | plan [seen aerial 2025], height [inferred] |

Grade [lidar]: walkway deck z 0 (N); ground W -5.0 (service road), S -4.0 to -4.5, E -2.9 to -3.5, under the
walkway and round the N wing -4.0. Walls run down to z -5.5.

## Facades (redone 2026-12-21)

| Face | Model | Mark |
|---|---|---|
| All walls | pale grey-tan exposed aggregate; sunlit photo 193,193,162 | [seen sv_Sfac Jun 2026] |
| N, glazed link to MS | 2 m dark panes, thin mullions z -0.3 to 2.8, dark brown ribbed fascia up to the roof edge | [seen sv_Link, sv_Wwing Jul 2026] |
| N-wing theatre | rounded corners, slot in a splayed reveal with a rounded head, name bar | [seen sv_Nslot, sv_Wwing Jul 2026] |
| Low N wing, NE, N and W faces | window band z -0.9 to 1.5, 0.75 m deep, split by fins (pitch 2.65 m NE, 2.8 m N), fascia above, sill band below, B1 set back 0.95 m | NE, N [seen sv_NE Jul 2026]; W fin positions [inferred] |
| E podium face | two tiers of fins, pitch 2.35 m (z 1.45 to 3.95, 1 m deep; z 0.1 to 1.45, set back 0.5 m), 1.45 m fascia, B1 set back | [seen sv_Eface Jun 2026] S of (28.5, 10.7); N of it [inferred], same pattern carried on |
| SE podium face | upper tier only, solid band below | [seen sv_Eface Jun 2026], post positions approximate behind trees |
| S box | blank rounded wall, window slots at both ends, tan service doors (pair and single), two low ramp walls, name bar | [seen sv_Sfac, sv_Sdoor Jun 2026], ramp walls also [plan B1] |
| Link to SS | steel doors, concrete band, ribbon window z 1.05 to 3.55, ribbed fascia to 5.4 | [seen sv_Sdoor Jun 2026] |
| Porch under the BI bridge | storefront panes z -3.9 to -0.7, terrace wall | panes [seen sv_Edoor, sv_Eporch Jun 2026], pane positions +-1 m; wall line [plan B1] |
| W, SW podium walls | blank concrete | [inferred]: never seen at ground level |
| N podium W of x -22 | party wall with MS | [lidar, seen aerial 2025] |

## Plans (`plans/`)

`data/ST.json` floors 01 and B1: 01 outline/OSM IoU 0.91. B1 lies at the lower grade W, S, E
(about z -4.5), so B1 is a partly exposed storey there [inferred from lidar grade]. Its outline stands
about 1 m behind floor 01 on the N wing and the E face (modelled) and about 5 m behind it on the W face
(not modelled: no photo shows whether the space under it is open). Corridor 103Z
on the 01 plan is the BI skybridge (modelled as `BR_BI_ST`, not here).

## Known gaps

- W and SW elevations are unknown: no openings, loading doors or entrances modelled there.
- Thin pour lines and the uneven hand-worked edges of the concrete are not modelled.
- E exit ramp [plan B1, aerial 2025]: the two walls are there, the door between them is not (no photo).
- The E door node sits behind a bridge post in every photo; the pane positions of the porch are approximate.

## Entrances (ak.entrance)

Source: OSM entrance nodes (data/osm_paths.json) within ~30 m of the footprint; eye-level Street View
(UC Geospatial, Jun-Jul 2026, view-only, `refs/view_only/SHOTS.md`). Cameras: renders/ent_N, ent_link,
ent_E, ent_S and view-only vo_sv_Edoor, vo_sv_Sdoor (`MK_GROUND=-3.5 MK_CAMS=...`).
Retagged 2026-12-10: [seen sv Jun-Jul 2026] = matched to the photo.

| Where | OSM tags | Position | Look |
|---|---|---|---|
| N-wing theatre N face, slot (u 1.25-1.55 from (-8.67, 39.72)) | entrance=yes, door=hinged, level 0 | [seen sv Jul 2026] slot | [seen sv Jul 2026] ~0.3 m dark slit, full height. No door modelled: foot hidden by shrubs, existence [inferred] unconfirmed |
| Glazed MS link, W end (z -0.3) | entrance=yes | [inferred] | glazing [seen sv Jul 2026]. Door pair [inferred]: leaves not visible |
| E podium, 1.4 m facet at (20.4, -13.2), floor -3.2 | entrance=yes, door=double, level 0 | [OSM] | [inferred] 0.9 m recess, dark glazed pair: a bridge post hides it. The square columns in the photo stand 7 m out and belong to BR_BI_ST; the terrace wall is modelled on its B1 plan line |
| Link to SS, facets (5.6, -32.9) to (8.6, -31.4), floor -3.95 (lidar grade) | entrance=yes, access=permissive, level 0 | [seen sv_Sdoor Jun 2026] | [seen] single grey steel leaf and a pair, square lites, dark transom |

Skipped: node (16.4, -29.5) access=private, nodes (-28.1, -47.9) and (-48.8, -57.9) (no outdoor pano),
service trapdoor (19.3, -56.6).

## Still [inferred]

N slot door; link door pair; E door look; W and SW blank walls; E fins N of (28.5, 10.7); W-face fin positions
of the N wing; heights of the dividers, terrace and ramp walls; all unseen OSM doors.
