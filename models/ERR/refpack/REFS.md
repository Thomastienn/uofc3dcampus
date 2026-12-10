# ERR reference pack

Energy Resources Research Building (ERRB), 3512 33 St NW, University Research Park (now
University Innovation Quarter), University of Calgary. Part of the UIQ portfolio with URC,
LSIH, ARCB and MEB (Williams Engineering condition assessment; the building has elevators).

Marks: **[lidar]** = NRCan HRDEM 1 m DSM (2020), view only. **[seen]** = visible in a listed photo (here only view-only ones). **[plan]** = read from
`plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/23647426
(51.0838109, -114.133557). z = 0 = ground at the N entrance (LiDAR ground: N +0.8 m over the datum, W/S/E sides about 0.8 m lower, hidden by the render ground).

## Photos

No committable photo exists (see `../refs/SOURCES.md` for what was searched).

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/view_only/vo_kartaview_242940107.jpg | unverified, view only | N wing W face, raking, from 33 St NW at about (-42, -10), heading ~9 deg, ~40-65 m | Red-brown brick, full-height dark slot windows each with a cream precast fin, roughly every 4 m, beige fascia band; top about 5 m above eye, so ~7 m total. Blue glass behind at left is a building further N (not ERR) |
| ../refs/view_only/vo_esri_z19.jpg | Esri, view only | Roof, nadir, ~0.19 m/px | Light grey roofs; N wing casts a ~66 px (12.4 m) WNW shadow, W block ~28 px; roof plant on the E block; no step seen between N wing and central block |
| ../refs/view_only/vo_esri_z17.jpg | Esri, view only | Context | 33 St NW 47 m W of the building, parking SE, URC to the NW |

Coverage per face: N wing W face 1 (view only, partly behind trees). All other faces 0.
Roof: satellite only.

## Plans and placement

- Only floor 01 exists in `data/`. Its outline covers the N wing, the W block (room 121) and a
  link strip, not the central, E and S blocks, so outline/OSM IoU is 0.459. The sheet
  footprint matches OSM (IoU 0.957, centroid offset 0.6 m), so the placement is fine. The
  footprint is OSM.

## Massing

| Part | Ring (model frame) | Height | Source |
|---|---|---|---|
| N wing | x -12..9.3, y 10..55.5 | brick to 6.0 m, fascia to 7.0 m, 2 storeys | [seen] height and facade (view only), [lidar] roof 7.9 m over datum = 7.1 over N ground; storey count [inferred] |
| N entrance bump | x -3..0.2, y 55.4..58.5 | 7.0 m (full height; old script had 4.5 m [inferred]) | [plan] bump; [lidar] cell (-1,56) median 7.7 m = roof level, so the bump is full height |
| Core: central, E and S blocks | rest of the OSM ring minus W block | same as N wing (7.0 m) | [inferred]; Esri shows no step at the N wing junction |
| E block roof plant | two boxes about (14.5, -5.3) 3.4 x 9.4 and (21.7, -9.5) 6.6 x 6.6 | tops 9.3 / 8.6 m over z=0 (+2.3 / +1.6 over the 7.0 m fascia); old script 2.4 / 2.8 [inferred] | [seen] Esri; heights [lidar] (peak 9.9 m over datum, 63 m2; cells up to 10.1) |
| W block (room 121) | x -19.5..-5, y -5.1..6.9 | 4.0 m + 0.8 m fascia, 1 storey | [plan] outline; height [inferred] from its shorter Esri shadow (~0.45 x N wing); [lidar] 4.3 m peak (22 m2) and mixed cells 4.6-7.0 m over datum, unresolved |

The Esri shadow ratio N wing : URC (18.8 m) came out near 1 : 1, which conflicts with the
KartaView frame; the frame is the more direct evidence, so the N wing is ~7 m [inferred
height uncertainty about +-2 m].

## Facades

- N wing W face: brick_red, slot windows (curtain_grey 0.8 m) with a cream fin, 4 m bay,
  beige fascia (cream_precast x (0.95, 0.9, 0.8)) [seen view only].
- All other faces of the N wing, core and W block: same treatment [inferred].
- N entrance storefront [inferred]. Loading doors, other entrances: not modelled (unknown).
- Roofs: cf_roof_grey [seen Esri, light grey].

## LiDAR (added in the archkit remodel)

`python3 models/_tools/lidar_heights.py ERR`: datum 1106.00 m asl; ground by side N +0.8, NE +0.9,
E +0.5, SE -0.1, S +0.9, SW +0.1, W 0.0, NW +0.9. Roof levels over datum: 4.3 m (22 m2), 7.9 m
(1878 m2), 9.9 m (63 m2); top 12.2 m (99th pct 10.1). Main roof is one level (7.7-8.1 m cells over
the N wing, core, E and S blocks), confirming no step at the N wing junction. Files in
`refs/view_only/` (lidar.npz, lidar_heights.txt, lidar.png), gitignored.

## Entrances

No OSM entrance node within 70 m of the footprint (`osm_doors.py ERR`), so no node id is cited; no
eye-level photo exists.
- Main, N face of the bump (u 0.4..2.6 of 3.0 m; [inferred] from the old script's storefront on the same
  face): recess 0.3 m, leaf pair 0.95 m, transom to 3.0 m, flat dark canopy 1.8 m out at 3.5 m, 2 steps,
  opener post. Camera `ent_N`; `renders/cmp_ent_N_before_after.jpg` (left old, purple because the old
  .blend lost its texture; right new). Position and look [inferred].
- Loading doors, other entrances: unknown, not modelled.

## Source data kept from the old build

KartaView 242940107 (sequence 1180165, 2018-05-10, view only) for the N wing W face. Esri shadow ratio
N wing : URC (18.8 m) conflicts (about 1:1); the frame is preferred (N wing ~7 m, +-2 m), now backed by
[lidar]. Slot windows 0.8 m with a 0.25 m cream fin every ~4 m; fascia tint (0.95, 0.9, 0.8) on cream
precast; roofs light grey. Materials: cf_brick_red, cf_precast_cream, cf_glass_dark, cf_roof_grey,
cf_trim_dark (coping), cf_rooftop_mech; entrance cf_glass_clear, cf_mullion_silver.
