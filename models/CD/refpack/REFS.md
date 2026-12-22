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

- Roof and plan (view only): City of Calgary aerials, 16-18 Sep 2026 (also 2021, 2023, 2025), about 0.09 m/px. OSM sits about
  0.8 m west of the photo; roof displacement at 15 m is 2.3 m E, 1.3 m N.

## Remodel of 2026-12-21: what changed
Cameras of ref1, sv_main and sv_chamfer were fitted on wall corners (within about 6 px), then positions read off the photos.
| Part | Now | Source |
|---|---|---|
| Brick | pale buff, sunlit (234, 229, 194), units about 0.3 x 0.1 m (measured: 4.35 px at 47 px/m). Drawn with the library brick relief at 1.8 m per tile on the white membrane sheet, tinted buff (`cf_brick_white`, defined in build.py), since cf_brick_buff is much darker and a tint only darkens | [seen sv_chamfer Aug 2026, sv_main Jun 2026] |
| Bay stacks | 3.0 m wide, nearly flush, white frame; per storey 3 lites over 3 low lites, pale spandrel 0.7 m | [seen sv_chamfer, sv_s_a, sv_w_c, Aug 2026] |
| Louvres | open blades, 1.25 m out, on south stacks only; none on west, east and chamfer walls | [seen sv_s_a, sv_w_c, sv_chamfer, Aug 2026] |
| Windows | 1.1 x 1.75 m, white frame, low lite, teal lintel, pale sill; one column 1.25 m from each corner of a stack wall, two on 6 m walls, one on 3 m walls | [seen, same photos] |
| Top corner windows | 5-storey stack walls: wide window to a teal corner post | [seen sv_w_c Aug 2026, ref1 2010, ref2 2017] |
| Lobby windows | two storeys high, on both sides of the entrance | [seen ref1 2010; lower part of the E one in sv_main Jun 2026] |
| Stair recess | grey-green cladding, 1 m grid of pale lines, two window columns, dark strip over the canopy | [seen sv_main Jun 2026, ref1 2010] |
| Entrance box | pale panels, 5.4 m wide, stands out of the recess: doors 4.4 m out, canopy front 7.6 m out, top 4.05 m. The soffit rises 0.75 m to the front with panel joints and two lights. The slope is real: its joints in sv_main meet 80 px under the horizon (0.23), and ref1 shows it from the side | [seen ref1 2010, sv_main Jun 2026, aerial 2026; depths +-0.7 m] |
| East entrance | under a stack at the N end of the 8.3 m wall x = 38.1, in a notch 2.9 m deep; it was on the chamfer, which has windows | [seen sv_chamfer Aug 2026] |
| Low glazed box | in the notch of the east wing, 1.25 m high: five white panels over a low row of glass | [seen sv_chamfer Aug 2026, aerial 2026] |
| North annex | new: two storeys, 11 x 5 m, roof 6.3 m | [seen aerials 2021-2026, lidar 6.7 m over datum]; facade [inferred] |
| Penthouses | main 5.6 x 7.7 m flaring to 6.8 x 8.9 m, top 19.6 m; east 4.8 x 2.4 m, louvre on its SW side, top 20.0 m | [seen aerial 2026, ref1; lidar] |
| Skylight | low triangular pyramid, not a square one | [seen aerial 2026] |
| Roof | neutral grey, white coping, 13 vents | [seen aerial 2026] |

## Massing (z = 0 = main entrance floor = datum + 0.4 m)
| Item | Value |
|---|---|
| Storeys | 5 x 2.95 m, roof deck 14.75 m, parapet to 15.15 m [lidar: main roof peak 15.5 m over datum, 1857 m2]. Old build had 3.8 + 4 x 3.3 m = 17 m [old, osm 20 m]: LiDAR contradicts it; 20 m = the penthouses |
| South end blocks | W (x -52..-37, y < -24.4) and E (x 24.5..40, y < -24.3): 4 storeys, roof 11.8 m, parapet 12.15 m [lidar 12.1-12.5 m, 84 m2]. Old build treated them as full height |
| Footprint | sawtooth: ~9.4 m bays with 2.4 m wing returns, east wing bent 45 deg [osm, seen aerial]. OSM edges 39+40 (entrance recess), 76+77 (chamfer) and 95+96 are collinear pairs, merged into one wall each [inferred] |
| E end block | the tall slab sticks out 0.88 m west of it (x 23.6..24.5); that strip is brick down to the ground [osm; closed brick building in sv_s_a, Aug 2026] |

## Which faces a photo shows
| Face | Photo |
|---|---|
| South front, east half | sv_main Jun 2026, ref1 2010 |
| South end blocks | sv_s_a, sv_s_b Aug 2026 |
| West face | sv_w_c Aug 2026; W wall of the SW block is blank with small vents, corridor end beside it is glazed |
| East wing, SE face | sv_chamfer Aug 2026, ref2 2017 |
| North faces, court walls facing E and W, NE wing north of the bend, annex | none (Street View tried again 2026-12-21: no outdoor pano). Pattern carried over by wall length [inferred] |

## Entrances (OSM nodes by position, ids unknown)
| Entrance | Position | Look |
|---|---|---|
| Main, S | node entrance=main at (-6.0, -4.5) [osm], drawn at (-6.3, -8.9): the real doors are in the front of the entrance box | two pairs of glass double doors, white frames, dark glass panel between, grey metal walls, deep canopy [seen sv_main Jun 2026] |
| E wing | node entrance=main at (39.0, 0.1) [osm], drawn at (35.2, -2.5) in its notch | double glass door with side lites, brick sides, glazed stack above [seen sv_chamfer Aug 2026] |
| N | node entrance=yes at (44.8, 36.7), edge 95 u 1.9 [osm]; hole u 0.8..3.0 | recessed double door, short canopy [inferred: no photo or pano coverage] |
| not modelled | service node (51.2, 52.7), 13 m off the footprint, access=private; main node (11.2, -52.8), 26 m off, access=private | belong to other buildings |

## Known gaps
- Not geo-checked in the viewer; ground floor datum from LiDAR ground (S side +0.5 m, others +0.1..0.4 m); terrain steps ignored.
- Still [inferred]: N door, facade pattern on faces no photo shows. Mapillary, Flickr, ucalgary.ca not tried.
- Bollards and phone box at the main entrance are left out.
- md has no window reveals: at a very flat angle a 0.1 m gap shows beside the frame.
