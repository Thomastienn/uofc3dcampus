# CD (Cascade Hall) reference notes

Upper-year residence at the west end of the residence area, built 1999 [ucalgary page]. No floor
plans. Tags: [seen] photo/aerial, [lidar] NRCan HRDEM 1 m 2020 (view-only, refs/view_only/lidar_heights.txt),
[osm] OpenStreetMap way/25619413 (ODbL), [inferred] deduced. Facts carried over from the old modelkit
build (git history, models/CD/build.py before the remodel) are marked [old].

## Sources
- ref1_cd_s.jpg: Wikimedia Commons "Cascade Hall, U of C.jpg" (2010-10-01, Shahroze Raza, public domain), S front.
- ref2_cd_e.jpg: KartaView 39924177 (2017-05-30, CC BY-SA 4.0), E wing from the access road.
- View only: UCalgary residence page hero photo (bay stacks, window heads, canopy, stair grid); Esri World
  Imagery z20 (roof, stair penthouses, skylight, canopy position) [old]; LiDAR (heights).
- Footprint: OSM way/25619413, 142 vertices, centroid 51.0760013, -114.1374598. Terrain: data/terrain.json
  (NRCan HRDEM, OGL-Canada) [old].
- Eye-level (view-only, not committed): Street View [sv] Jun 2026 main entrance, Aug 2026 chamfer/S end/W face; notes in refs/view_only/SHOTS.md (main checkout).
- Overpass blocked: no OSM node ids; doors cited by osm_paths.json position (osm_doors.py).

## Massing (z = 0 = main entrance floor = datum + 0.4 m)
| Item | Value |
|---|---|
| Storeys | 5 x 2.95 m, roof deck 14.75 m, parapet to 15.15 m [lidar: main roof peak 15.5 m over datum, 1857 m2]. Old build had 3.8 + 4 x 3.3 m = 17 m [old, osm 20 m]: LiDAR contradicts it; 20 m = the penthouses |
| South end blocks | W (x -52..-37, y < -24.4) and E (x 24.5..40, y < -24.3): 4 storeys, roof 11.8 m, parapet 12.15 m [lidar 12.1-12.5 m, 84 m2]. Old build treated them as full height |
| Entrance stair penthouse | rect(-6.4, 4.4, 6.6 x 9.0), to 19.5 m [lidar 19.9 m over datum; old rect and sage glass/panel look, seen aerial] |
| East stair penthouse | rect(30.9, 6.0, 4.2 x 5.0) rotated -45 deg, to 18.7 m [lidar 18.9 m at x 33 y 5; old seen aerial] |
| Pyramid skylight | 2.6 m square at (35.2, -2.2), rise 1.3 m [old seen aerial; lidar 17.9 m peak, 15 m2] |
| Roof vents | six 0.8 m boxes, 0.9 m high at old positions [old, inferred] |
| Footprint | sawtooth: ~9.4 m bays with 2.4 m wing returns, east wing bent 45 deg [osm, seen aerial]. OSM edges 39+40 (entrance recess), 76+77 (chamfer) and 95+96 are collinear pairs, merged into one wall each [inferred] |

## Facades
| Face | Content |
|---|---|
| South front | buff brick, white-framed punched windows with dark-teal heads and white sills, glazed bay stacks with grey-white sloped louvre awnings at storey lines, grey-green stair grid over a slab canopy [seen ref1, seen sv 2026-06/08 sv_main, sv_s_a, sv_w_c, sv_chamfer] |
| East wing east face | same kit [seen ref2, seen sv 2026-08 sv_chamfer] |
| All other faces | bay stack on each ~8.5-10.5 m wall, 1.3 m windows every ~3.3 m elsewhere, none on walls under 2.9 m [inferred from plan; kit and colours seen sv_s_a, sv_w_c: windows ~1.2 m wide, 1 per ~2.2-3.3 m, not measured] |
| Roof | gravel, white coping, two stair penthouses, skylight, vents [seen aerial + ref1] |

## Entrances (OSM nodes by position, ids unknown)
| Entrance | Position | Look |
|---|---|---|
| Main, S | node entrance=main at (-6.0, -4.5), edge 39 u 3.5 [osm]; hole u 1.2..4.9 | two pairs of glass double doors (4 leaves), pale silver frames, no transom, flush landing, white panel walls each side, grey slab canopy with white-grey fascia and grey soffit [seen sv 2026-06 sv_main; render check renders/view_only/cmp_sv_main.jpg]. Canopy column at the E end [seen commons ref1_cd_s.jpg]. Fixed panel between the pairs is only a 0.1 m mullion (archkit has no wider `mid`); canopy W-corner wrap, depth 2.8 m, opener post [inferred] |
| NE chamfer | node entrance=main at (39.0, 0.1), edge 77 u 0 [osm]; hole u 0.2..2.4 | recessed double glass door, white soffit, no canopy, flush [seen sv 2026-08 sv_chamfer] |
| N | node entrance=yes at (44.8, 36.7), edge 95 u 1.9 [osm]; hole u 0.8..3.0 | recessed double door, short canopy [inferred: no photo or pano coverage] |
| not modelled | service node (51.2, 52.7), 13 m off the footprint, access=private; main node (11.2, -52.8), 26 m off, access=private | belong to other buildings |

## Known gaps
- Not geo-checked in the viewer; ground floor datum from LiDAR ground (S side +0.5 m, others +0.1..0.4 m); terrain steps ignored.
- Still [inferred]: N door, facade pattern on faces no photo shows, vents, roof, canopy depth, opener post. Mapillary, Flickr, ucalgary.ca not tried.
- Facade colour is a shade more orange than ref1.
- ref1 camera is hand-placed (no clear corners).
