# MS reference pack

Mathematical Sciences, University of Calgary, 612 Campus Place NW (building 15). Lower 3 floors
completed November 1969 (Burns & Dutton), upper 5 floors July 1972 (Cana Construction); architect
Alberta Dept. of Public Works (UCalgary facilities page). Earth Sciences is W (link on F01),
Science Theatres is SE.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from the floor plans in `plans/`.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/1316801140
(51.0799971, -114.1278979). z = 0 is storey 01 at about 1110.4 m ASL.

## Photos

No committable photo exists (see `../refs/SOURCES.md`). All photos are view only.

| File (refs/view_only/) | Licence | Viewpoint | Used for |
|---|---|---|---|
| vo_st_drone.jpg / vo_drone_ms.jpg | All rights reserved | UCalgary drone pano, from the E, high, ~150 m | E face, N face (oblique), roof, penthouse, E wing; camera fitted (7 points, rms 9.7 px), cmp in `renders/view_only/` |
| vo_esri_wide.jpg | Proprietary | Satellite, vertical | Roof panel grid, penthouse box near the N edge, N band roof strip |
| vo_fac_980.png | All rights reserved | Interior of the N corridor band | Glazed outer wall, brick piers, timber ceiling |

Coverage per face: E [seen] (drone). N [seen] oblique only (drone: small punched windows,
1-storey band in front). Roof [seen] (drone + satellite). S [inferred]. W [inferred].

## Heights

- Penthouse top 1145.57 m ASL = z 35.2 [dataset: City of Calgary 3D Buildings, struct 1557074,
  max at about (-2, -3), the P1 SE corner].
- Ground: 1110.74 m at the E end, 1106.41 m at the W face [dataset]. Storey 01 is put at the E/N
  grade; B1 (z -4.2..0) is exposed on the W face [plan + dataset; appearance inferred: blank].
- 8 storeys B1 + 01-07 (facilities page "3 + 5 floors") [plan]. Storey 4.2 m, main roof z 29.4,
  parapet 0.8 m: solved from the drone (penthouse about 5.8 m above the roof, core 26.9 m above
  the E wing roof) and the dataset max [seen, measured].
- E wing and N band roofs z 4.8 [inferred from drone + dataset].

## Massing

- Tower = F02 outline (02-07 identical) [plan]. F02 IoU with OSM is 0.75 because OSM includes
  the 1-storey N band and E wing; not a placement error (F01 footprint IoU 0.90).
- E and W end cores: 17.8 m wide projections, 3.5 m deep, blank precast, a glazed stair slit
  (0.8 m) up the middle, rising 1.5 m above the parapet [seen E; W inferred as a mirror].
- Penthouse = P1/P2 outline as first placed (20 x 10 m, x -19..1, y -3.4..6.9; the fixed layout.json
  puts it 4.3 m W, against the City max and the drone fit, so build.py pins it), one box to z 35.2 [plan; seen in
  drone + satellite; P1/P2 low IoU is expected for a roof box]. Blank precast [seen].
- N corridor band (y 8.5..14.8) and E wing (x 39..45): OSM footprint at 1 storey [plan + seen].
- N vestibule (F01 room 1042, x -2..5, y 15..21): glass box to z 4.0 [plan; glass inferred].
- W link to Earth Sciences: modelled whole in models/BR_ES_MS (raised over Campus Pl NW).
- B1 beyond F01 to the E (x 45..50.3, y -13..10.3) carries a raised walkway: LiDAR 2020 DSM puts the
  walk at z -0.8 (N) .. +0.2 (S), the bare ground E of it at -4 and N of it at -1.4 (the 1 m DTM is
  interpolated under the deck, -2..-3.4). Modelled as a flat concrete deck at z -0.3 with retaining
  walls to B1 [lidar; appearance inferred]. The E wing walls go down to B1 (grade -1.4 N, -3.8 S)
  [lidar]. The walk keeps sloping down E of x 50.3 to ~54 (stairs or ramp?): not modelled.
- The curved B1 N edge is below grade: not modelled.
- N vestibule: concrete plinth to z -0.7 (LiDAR grade -0.6 at the door) [lidar].

## Materials

- Pinkish-beige precast, fine panel joints: `cream_precast` tinted (0.93, 0.9, 0.92), warm grey-beige [seen; SV 2023 from the N, pano 51.0808976,-114.1275357].
- Long N/S faces: small punched windows, `precast_punched_25` per storey [seen N oblique; S inferred].
- Roof: tan panels in a 2 x 4 grid, `roof_membrane` tinted [seen].
- N band: `storefront` (tall glazing, dark fascia) [seen interior]. E wing: `ribbon_window`
  (clerestory band) [seen in drone, roughly].
