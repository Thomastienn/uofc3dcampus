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

## Massing
| Part | Eave | Ridge | Source |
|---|---|---|---|
| Low wings (SW wing, south end of the middle wing, y < -13) | 5.8 | 8.4 | ridge [lidar] grid 7-9 m; eave and 2 storeys [inferred] |
| Middle wings (y -13 .. split line) | 8.7 | 11.3 | 3 storeys, eave 8.7 [seen ref1]; ridge [lidar] 11-11.6 minus 0.3 |
| North 4-storey block (north of the split line) | 11.5 | 13.8 | OSM 4 levels 13 m, eave [osm, seen]; ridge [lidar] grid 13-14.3 |

- Zigzag footprint, four wings [osm, seen aerial]. Ridge polyline (-23.6,-27.7), (-6.4,-36.5), (11.9,-4.9), (-3.85,22.4), north ridge (-2.4,23.2)-(18.6,35.35) [seen aerial]. Hip roofs, half width 7.8 m [inferred; the old build used 8.6 / 9.2, which overhung the walls].
- Split line (-6.62,11.6)-(10.4,17.39) where the 4-storey block starts [lidar grid, inferred]. The old build put it further north, (5.8,18.4)-(-12.7,22.4).
- Storey 2.9 m [old build, inferred].

## Faces
| Item | Content |
|---|---|
| East side by the porch | brick ground floor, tan stucco, cream three-sided bays under gablets (3.5 m wide, 0.95 m out), gabled porch on round columns [seen ref1] |
| Bays and windows elsewhere | bays forced at wall midpoints (15.3, 6.05), (20.55, -3.25) [seen]; other walls ~7.5 m sections, a bay on wide ones alternating, windows 1.4 x 1.35 every ~2.9 m [inferred, generated from wall length] |
| Roof | brown, low pitch, hipped ends [seen aerial] |
| Colours | brick tan-brown (tint lightened, was too red), stucco beige-tan, cream bays, brown roofing, dark fascia [seen ref1, seen sv Aug 2026]; upper-floor windows have cream surrounds and grey/dark frames, north block ground floor has a ribbon window [seen sv, north block rhythm not rebuilt] |
| Not modelled | name sign in ref1 |

## Entrances (osm_doors.py positions)
| Id | Position | Look |
|---|---|---|
| E1 east porch (13.1, 12.7), mid of the wall (15.21,9.12)-(11.01,16.34) | no OSM node; position [seen ref1, aerial] | 4.6 m wide, 5 m deep gabled porch, two round columns, cream arched front, brown shingle roof, dark fascia (canopy now dark), glazed double door in dark frames, no steps or ramp, bollard beside the path (position approx) [seen sv Aug 2026]; leaf width, transom [inferred, dark interior] |
| E2 (9.0, 20.0), edge 30 u 3.6 | OSM entrance=yes [osm]; moved 0.6 m along the wall [inferred] | in the alcove between the middle wing and the north block; single door, 0.4 m recess, small canopy [inferred]; NOT visible in any Street View pano, unconfirmed |
| E3 (-26.0, -19.2), edge 78 u 2.1 | OSM entrance=yes [osm] | west end of the SW wing; single door, 0.5 m recess (deeper), small brown canopy [seen sv Aug 2026, tree-covered]; leaf colour [inferred] |
| (23.5, 62.1) | OSM entrance, access=private, 19 m off the footprint | not modelled |

## Gaps
No eye-level photo of the west, south and north faces: window and bay rhythm there is generated.
Low-wing storey count and the split line are guesses from LiDAR. Not checked in the running viewer.
