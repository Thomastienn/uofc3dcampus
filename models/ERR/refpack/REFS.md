# ERR reference pack

Energy Resources Research Building (ERRB), 3512 33 St NW, University Research Park (now
University Innovation Quarter), University of Calgary. Part of the UIQ portfolio with URC,
LSIH, ARCB and MEB (Williams Engineering condition assessment; the building has elevators).

Marks: **[lidar]** = NRCan HRDEM 1 m DSM (2020), view only. **[seen]** = visible in a listed photo or aerial (all view only). **[plan]** = read from
`plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/23647426
(51.0838109, -114.133557). z = 0 = ground at the N entrance (LiDAR ground: N +0.8 m over the datum, W/S/E sides about 0.8 m lower, hidden by the render ground).

## Photos

No committable photo exists (see `../refs/SOURCES.md` for what was searched).

| File | Date | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/view_only/kv_242940107.jpg | May 2018 | N wing W face, raking, from 33 St NW at (-42, -10) | Brick, full-height window slots, fins, 1.6 m fascia, thin dark roof edge, light plinth |
| ../refs/view_only/kv_190010423.jpg | Jan 2018 | N wing W face, frontal, from (-71, 41) | Bay 3.07 m; slot 1.5 m = pane, fin, pane; upper glass, brown panel, lower glass |
| ../refs/view_only/kv_10213694.jpg | Sep 2016 | same bays in the sun | Orange-brown brick, warm grey precast, tan-brown panel |
| ../refs/view_only/kv_242940105.jpg | May 2018 | Lobby block from (-42, -37), behind pines | Light fascia about 1 m, brick, dark opening from x -16.1 on |
| ../refs/view_only/air_2017.jpg, air_2019.jpg | 2017, 2019 | all W faces, 2017 also N faces | Fin rows; blank N end wall; upper floor of the core over the W entrance |
| ../refs/view_only/air_2022.jpg, air_2025.jpg, air_2026.jpg | 2022, Jul 2025, Sep 2026 | all E faces, roof | Fin rows, glazed corner bay, service door, S porch door, roof plant |

All view only. Coverage per face: W and E faces, N wing N face, E block N face, roof. The windows are the same in the
2017-2019 and the 2022-2026 photos, so the 2016-2018 street photos still hold. Not seen: S faces, lobby at eye level, any door close up.

## Plans and placement

- Only floor 01 exists in `data/`. Its outline covers the N wing, the W block (room 121) and a
  link strip, not the central, E and S blocks, so outline/OSM IoU is 0.459. The sheet
  footprint matches OSM (IoU 0.957, centroid offset 0.6 m), so the placement is fine. The
  footprint is OSM.

## Massing (rebuilt 2026-12-21)

| Part | Ring (model frame) | Height | Source |
|---|---|---|---|
| Main block: N wing, core, E block, S wing | OSM ring less lobby and porches; W wall of the core at x -13.6 | 7.0 m, one level, thin dark roof edge, no parapet wall | [lidar] 7.8 over datum; [seen air 2022-2026] |
| Lobby block (part of room 121) | x -19.5..-13.6, y -5.1..6.9 | 3.4 m, 1 m fascia | [lidar] 4.2 over datum; [seen kv_242940105]. The old model ran this low block E to x -5, under the core |
| N and S stair porches | x -3..0.2, y 55.4..58.5; x 3.2..6.3, y -44.5..-41.4 | 4.9 m | [lidar] 5.5 and 5.8 over datum (blurred, +-0.7 m); lower than the roof in every aerial |
| Covered W entrance | x -13.6..-9.9, y -14.0..-5.2, under the upper floor | soffit 2.4 m | Overhang [seen air_2017: the upper windows end at a light band at half height with ground under it]; position [plan: vestibule 121A opens S]; depth, back wall [inferred] |
| Roof plant | penthouse, 3-fan condenser, 3 ducts, dunnage, stack, 14 turbine vents, 6 boxes | penthouse 9.3 m, the rest from shadows | [seen air_2026], [lidar] 10.1 over datum |

## Facades

- Bay 3.07 m: slot 1.5 m wide, 0.17 m precast fin in the middle, up to the fascia; glass 3.75-5.4 m, brown panel 1.7-3.75 m, glass
  0.25-1.7 m [seen kv_190010423, kv_10213694]. Fin positions per wall are read from the aerials (lists at the top of build.py):
  N wing 14 (W and E), S wing 8 (W and E), E block 4 plus one upper window over the service door, core W 6 upper windows.
- N end wall and E block N face: blank brick [seen air_2017]. S faces, core returns, lobby walls: blank [inferred from the N end].
- S wing E face, corner with the E block: 2.8 m glazed bay over the full height [seen air_2022, 2025, 2026].
- Colours: brick = cf_brick_buff x (0.86, 0.68, 0.66); fascia and fins = cf_precast_cream x (0.94, 0.93, 0.95) [seen kv_10213694, kv_242940107].

## LiDAR (added in the archkit remodel)

`python3 models/_tools/lidar_heights.py ERR`: datum 1106.00 m asl; ground by side N +0.8, NE +0.9,
E +0.5, SE -0.1, S +0.9, SW +0.1, W 0.0, NW +0.9. Roof levels over datum: 4.3 m (22 m2), 7.9 m
(1878 m2), 9.9 m (63 m2); top 12.2 m (99th pct 10.1). Main roof is one level (7.7-8.1 m cells over
the N wing, core, E and S blocks), confirming no step at the N wing junction. Files in
`refs/view_only/` (lidar.npz, lidar_heights.txt, lidar.png), gitignored.

## Entrances

No OSM entrance node within 70 m of the footprint (`osm_doors.py ERR`), so no node id is cited; no door seen close up.
- Main, W: pair of doors facing S under the overhang [position from the plan and the forecourt path, air_2025; leaves inferred]. `ent_W`.
- S wing E face, foot of the glazed corner bay, path from the E parking [bay seen, leaves inferred]. `ent_SE`.
- E block E face, y -7: service doors under a single upper window, small canopy, paved pad [seen air_2025, leaves inferred]. `ent_E`.
- S porch, E face near its S end: light single door [seen air_2025, air_2026]. `ent_S`.
- N porch, N face: door kept from the old model [inferred]; its canopy and steps are gone (none in the aerials). `ent_N`.

## Source data kept from the old build

Esri shadow ratio N wing : URC (18.8 m) came out near 1:1 and conflicts with [lidar] and the photos; not used.
