# OL (Olympus Hall) reference notes

Upper-year residence from the 1988 athletes' village, twin of Glacier Hall. No floor plans.
Marks: [seen] photo or aerial, [osm] OpenStreetMap, [lidar] NRCan HRDEM 1 m (2020), [sat] Esri imagery,
[inferred] deduced. Frame: origin = vertex mean of way/25619421 (ODbL); z = 0 = floor of the east porch,
about 0.3 m above the LiDAR datum (10th percentile of ground outside the walls, 1106.27 m asl).

## Sources
- Footprint: OSM way/25619421 (4 levels, 13 m) [osm]. Entrance nodes via `osm_doors.py` (osm_paths.json; Overpass not queried, no node ids).
- LiDAR: `refs/view_only/lidar_heights.txt` (gitignored). Roof levels 8.7 m (210 m2), 10.3 m (126 m2), 13.1 m (168 m2); ground E +0.2, N +0.5, NE +0.8, rest +0.1..0.2.
- ref1: KartaView photo 25982857 (2017-04-10, heading 231, CC BY-SA 4.0), `refs/ref1_ol_e.jpg`: east side with the porch.
- Street View, Aug 2026, UC Geospatial (view-only, `refs/view_only/SHOTS.md`, gitignored): E1 x3, E3 x1, north block x3. Tag `[seen sv Aug 2026]`.
- Viewed only, not stored: UCalgary residence page hero photo; KartaView 30415002; Esri World Imagery z20 (roof ridges, entrance corner).
- City of Calgary aerial, 16-18 Sep 2026, 0.094 m/px (cached in `data/ref/pictometry_2026/z20`, git-ignored): roof shape, seams, gablets, ventilators, porch roof. Tag `[aerial 2026]`. It leans: roofs of the north block sit about 2 m too far east in it.

## What changed on 2026-12-21
Rebuilt from the Street View photos of Aug 2026 and the aerial of Sep 2026. ref1 (2017) agrees with them.
- Brick is light tan (was red-brown) and covers the full height of every wall piece that steps forward; the pieces that step back are stucco over a brick ground floor [seen sv_porch_E1, sv_porch_E1_close, sv_E2_from_NW].
- The main entrance is in the notch between the middle wing and the north block, on the OSM node. The older build had the porch on the east wall at (13.1, 12.7), where the photos and the aerial show two bays [seen sv_porch_E1, aerial 2026].
- Roof: one slope per side of the ridge down to eaves that follow the zigzag (was: rectangular hips that stuck out past the walls) [aerial 2026, lidar].

## Massing
z in the model frame (LiDAR datum + 0.3 m). Roof height over the plan: ridge - 0.225 x distance from the ridge line.

| Part | Storeys | Ridge | Roof at the walls | Source |
|---|---|---|---|---|
| South-west wing and south part of the middle wing | 2 | 8.9 | 6.5-7.2 | [lidar] |
| Middle wing | 3 | 11.6 | 9.4-9.8 | [lidar], storeys [seen] |
| North block | 4 | 14.2 | 12.1-12.4 | [lidar], storeys [seen, osm] |

- Ridge line (-23.6,-27.7), (-6.4,-36.5), (11.9,-4.9), (-3.85,22.4), (18.6,35.35) [aerial 2026, lidar]; it runs on to a gable at the north-east end [aerial 2026].
- Level steps on the lines between ring vertices 65-15 (2 to 3 storeys) and 59-30 (3 to 4), gable walls in stucco, closed against the walls on both sides [lidar, seen sv_porch_E1, Aug 2026].
- South-west end: a hip 1.4 m lower with the main gable behind it [lidar, seen sv_E3_diag, aerial 2026].
- Storey 2.75 m, brick base to 2.6 m [seen, scaled on the fitted wall corners]. Eave overhang 0.6 m [aerial 2026].

## Faces
| Item | Content |
|---|---|
| Brick pieces | one three-sided cream bay per 4.4-4.8 m, 3.0 m wide, 0.55 m out [size scaled from the photos], window band on every upper storey, wide three-part window below; bay fronts pale yellow cream, (239,237,199) in sv_porch_E1_close; a slot 0.85 m wide with narrow windows between two bays, its back wall the same tan brick; downspouts [seen] |
| Which walls | east 22-23, 26-28, 33-35 [seen sv_porch_E1]; north 46-48 [seen sv_E2_from_NW]; west 60-61, 66-67, 70-71, 75-76, south-east 13-14, south 4-5 [aerial 2026: gablets; the storeys below them inferred from the seen bays] |
| Gablets | low yellow-cream front with a half-round opening, flush with the eave, small roof running about 2.5 m back [seen, aerial 2026] |
| Stucco pieces | two-lite brown windows of 1.35 x 1.25 m about every 3 m, flat cream surround 0.27 m on the upper storeys [seen on 20-21, 24-25, 49-50; the rest inferred] |
| North block, ground floor, wall 49-50 | one window, then 5 pairs of high panes [seen sv_E2_from_NW, sv_north_block_N] |
| Blinds | about 2 panes in 5 show a pale blind [seen]; which ones is arbitrary |
| Roof | grey-brown tiles, courses (every second one drawn), raised seams at the steps, light ventilators, small dormer on the SW wing [aerial 2026; dormer height inferred] |
| Not modelled | name sign on the lawn, planters and bins at the porch |

## Entrances (osm_doors.py positions)
| Id | Position | Look |
|---|---|---|
| E1 main doors | OSM entrance=yes at (9.0, 20.0) [osm]; the glazed screen stands 1.4 m in front of it, across the mouth of the notch [seen, position from the two porch photos] | double door in a dark glazed screen; open barrel arch in a cream gable, two round cream posts 2.8 m apart, tiled roof 6.5 m long along the path [seen sv_porch_E1, sv_porch_E1_close, aerial 2026] |
| E3 south-west door | OSM entrance=yes at (-26.0, -19.2) [osm]; the photo shows it in the inner corner, 2.5 m further along the wall | single door, 0.5 m recess, hipped tiled canopy round the corner [seen sv_E3_diag]; leaf colour [inferred] |
| (23.5, 62.1) | OSM entrance, access=private, 19 m off the footprint | not modelled |

## Gaps
- No photo from 2020 or later of the south side, the south-east side and the west courtyard: windows there follow the seen pattern [inferred]. Nothing in the aerial shows gablets on 7-8 and 9-10, so they are plain stucco pieces.
- Real strips of the roof step by up to about 0.3 m at the seams; here one plane runs through and only the seam is raised.
- `check:ground` reports a sink of 1.4 m at the north tip, before and after this round: the drawn terrain is higher there than the LiDAR ground (+0.5 to +0.8 m over the datum) and the photos, which show the full brick base.
