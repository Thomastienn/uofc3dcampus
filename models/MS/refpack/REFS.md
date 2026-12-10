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
| sv_main_door_n.png, sv_main_door_detail.png, sv_n_band_glazing.png | Google, all rights reserved (view only) | Street View UC Geospatial Jul 2026, N of the entrance, 15-20 m (requested viewpoint 51.0802203,-114.1277286; true camera unverified) | Main entrance box, canopy, doors, N band, tower windows; cmp in `renders/view_only/` |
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

## Materials (archkit library; `K.tint` for colour)

- Walls: `cf_precast_cream` tinted (0.93, 0.9, 0.92), warm grey-beige [seen; SV 2023 from the N, pano 51.0808976,-114.1275357].
- Long N/S faces: punched window pairs (1.7 x 1.7 m, sill 1.0, 3 m pitch, `cf_glass_dark`, 0.2 m reveals, concrete sills), 7 rows [seen sv 2026-07 N: cream precast, dark window pairs in a regular grid; sizes fitted by eye, pitch inferred]. End cores blank with a 0.8 m glazed slit [seen E].
- Roof: tan panels, `cf_roof_gravel` tinted (0.74, 0.7, 0.64) [seen]; panel grid not modelled.
- N band: grey board-formed concrete skirt 0-1.5 m, dark glass strip 1.5-3.4 m (mullions every 3 m), dark-brown fascia 3.4-4.0 m, precast to 4.8 [seen sv 2026-07 N, sv_n_band_glazing; skirt/strip heights read by eye; mullion pitch inferred; interior seen: brick piers, timber ceiling]. E wing: clerestory band 2.2-3.8 m, `cf_glass_dark` [seen in drone, roughly].
- Rooftop units (`cf_rooftop_mech`, hi tier): two small boxes on the penthouse, one on the N edge of the main roof [seen drone + satellite; position and size inferred]. They put the model top at 36.4 m, 1.2 m over the dataset penthouse max (35.2).
- lo tier: concrete, pavement -> precast; mullion, clear glass -> dark glass; mech -> gravel.

## Entrances

OSM entrance nodes (no ids kept in data/osm_paths.json; `osm_doors.py MS`):

- Main: node `entrance=main` at (-6.8, 34.6), 20 m N of the footprint on the path. Modelled on the N face of the entrance box (F01 room 1042, x -2..5, y 13..21). Look [seen sv 2026-07, sv_main_door_n/detail]: opaque cream walls, one bay 3.4 m wide with 4 glazed leaves (0.75 m) in dark frames, recessed 0.6 m, dark glass sidelight left, no transom, no steps (level apron falling to the lidar grade), sloped dark-brown canopy with deep fascia, brown roof slab. Box size, bay width, bay position along the wall, canopy depth, opener (none modelled): [inferred]; the photospheres' true camera position is unverified (URL echoes the requested viewpoint), so cmp is by eye.
- E wing E face: node (44.6, -10.1) at the S corner of the E wing, on the raised walk. Door shifted to u 0.5-2.9 of that face; 2 leaves, 1 step up from the deck (z -0.3), rails [position inferred, look inferred; no exterior photo].
- Not modelled: node (1.0, 13.1) on the N band wall inside the entrance box (interior door; no photo); node (58.1, -2.1) level 0, 13 m E of the E wing on the walk (neighbour or stair; no photo).

## Still [inferred] (no photo)

E wing door and E face clerestory, B1 door, S face, W face and end cores, rooftop units, B1/deck. The low beige 1-storey building with paired white-framed sashes (sv_n_lowbldg_a/b) was not matched to a model part, so the E wing and N band windows are unchanged there.
