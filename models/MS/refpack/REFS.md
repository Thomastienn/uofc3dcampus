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

| File (refs/view_only/) | Date | Licence | Viewpoint | Used for |
|---|---|---|---|---|
| sv_n_band_glazing.png, sv_main_door_n.png, sv_main_door_detail.png | Jul 2026 | Google, view only | Street View, UC Geospatial. True camera (12.5, 29.7, 2.4), headings 163.4, 203.6, about 218.6: fitted on 45 points of the window grid, rms 0.9 px (the URL keeps the requested position) | N window grid, N band, entrance box |
| sv_n_lowbldg_a.png, sv_n_lowbldg_b.png | Jul 2026 | Google, view only | Street View lawn N, camera about (-12, 61, 3), heading 156 (fitted, 1 px) | N face as a whole: 12 bays, blank core, 3 bays. The low tan building in front is another building |
| aerial_2026.jpg | 16-18 Sep 2026 | City of Calgary, view only | Vertical, 0.0938 m/px, x -55..65, y 40..-45. The tower top leans about 3.7 m W and 1.7 m N | Roof fields, penthouse, end slabs, S face from above, E wing and NE roofs |
| vo_st_drone.jpg, crop vo_drone_ms.jpg | 15 Aug 2019 (EXIF) | UCalgary, all rights reserved | Drone from the E, camera fitted on 7 points | E end, E wing windows, joints; nothing newer shows them, and the aerial of 2026 shows the same roof |
| vo_fac_980.png (not on disk) | ? | All rights reserved | Interior of the N corridor band | Glazed outer wall |

Coverage per face: N [seen 2026]. Roof [seen 2026]. E [seen 2019]. S [seen from above 2026: ribs and ledges over
the full length; window shape carried over from N, inferred]. W [slabs, slot and screens seen from above 2026; rest inferred].

## Changed in the 2026-12-21 round

- N and S faces: flat wall with punched 1.7 m squares -> 3.29 m bays with ribs, a bowed ledge per storey and splayed
  reveals 0.65 m deep; window pairs 1.82 x 2.36 m [sv_n_band_glazing, Jul 2026].
- N face: the blank core (19 m) with 12 bays E and 3 bays W of it was missing [sv_n_lowbldg_a, Jul 2026].
- Penthouse moved 4 m W and to the N edge, flush with the core [aerial_2026, Sep 2026; LiDAR].
- Roof: joints between the fields, screens and slot at both ends, penthouse vents [aerial_2026; drone 2019].
- N band: brown eave is the top edge, posts 1.65 m apart, ribbed concrete skirt [sv_n_band_glazing, Jul 2026].
- Entrance box: glass in the E side wall, pier left of the doors, battered dark roof all round [sv_main_door_detail, Jul 2026].
- E wing: dark glass between pale posts, white roof; NE corner higher, with tan pavers [drone 2019, aerial_2026].

## Heights

- Penthouse top 1145.57 m ASL = z 35.2 [dataset: City of Calgary 3D Buildings, struct 1557074,
  max at about (-2, -3), the P1 SE corner].
- Ground: 1110.74 m at the E end, 1106.41 m at the W face [dataset]. Storey 01 is put at the E/N
  grade; B1 (z -4.2..0) is exposed on the W face [plan + dataset; appearance inferred: blank].
- 8 storeys B1 + 01-07 (facilities page "3 + 5 floors") [plan]. LiDAR 2020 (../ST/refs/view_only/lidar.npz, minus
  1110.4 m): main roof 30.3, penthouse 35.4, end slabs 32.4-33.0, N band 4.1-4.4, NE corner 4.8, E wing 4.1, canopy 4.6.
- Storeys 02-07 4.1 m from z 5.0, fitted on Street View with the bay of 3.292 m (39.5 m / 12 bays) [seen, measured].

## Massing

- Tower = F02 outline (02-07 identical) [plan]. F02 IoU with OSM is 0.75 because OSM includes
  the 1-storey N band and E wing; not a placement error (F01 footprint IoU 0.90).
- E and W ends: two blank slabs 3.5 m deep with a 0.8 m stair slot between them, 0.8 m deep, standing 1.8 m above the
  parapet. E: N slab with its own roof, S slab a screen [drone 2019, aerial 2026]. W: two thin screens [aerial 2026].
- Dark roof pits behind the slabs: flat dark panels, depth unknown [aerial 2026].
- Penthouse = P1 outline (x -23..-3.8, y -2.6..7.7), blank precast [plan, LiDAR, aerial 2026].
- N corridor band (y 8.5..14.8) and E wing (x 39..45): OSM footprint at 1 storey [plan + seen].
- N vestibule (F01 room 1042, x -2..5, y 13..21): cream box to z 3.6, roof 3.55-4.65 with 1 m overhang [plan; seen sv 2026-07].
- W link to Earth Sciences: modelled whole in models/BR_ES_MS (raised over Campus Pl NW).
- B1 beyond F01 to the E (x 45..50.3, y -13..10.3) carries a raised walkway: LiDAR 2020 DSM puts the
  walk at z -0.8 (N) .. +0.2 (S), the bare ground E of it at -4 and N of it at -1.4 (the 1 m DTM is
  interpolated under the deck, -2..-3.4). Modelled as a flat concrete deck at z -0.3 with retaining
  walls to B1 [lidar; appearance inferred]. The E wing walls go down to B1 (grade -1.4 N, -3.8 S)
  [lidar]. The walk keeps sloping down E of x 50.3 to ~54 (stairs or ramp?): not modelled.
- The curved B1 N edge is below grade: not modelled.
- N vestibule: concrete plinth to z -0.7 (LiDAR grade -0.6 at the door) [lidar].

## Materials (archkit library; `K.tint` for colour)

- Walls: `cf_precast_cream` tinted (0.94, 0.92, 0.915), neutral cream-grey [aerial 2026 S face, SV 2026 N face; the 2019 drone photo is pinker, graded].
- Glass `cf_glass_dark`; the post between the two panes is precast [seen SV 2026]. Blank walls: a joint per storey [seen].
- Roof: `cf_roof_gravel` tinted (0.8, 0.77, 0.7), pale joints [aerial 2026].
- N band: `cf_concrete_ribbed` skirt to 1.1 m, glass 1.1-3.7, brown eave 3.7-4.35, 0.5 m out [seen SV 2026]. NE corner wall: same ribbed concrete [drone 2019].
- lo tier: concrete, pavement -> precast; mullion -> dark glass; mech -> gravel.

## Entrances

OSM entrance nodes (no ids kept in data/osm_paths.json; `osm_doors.py MS`):

- Main: node `entrance=main` at (-6.8, 34.6), 20 m N of the footprint on the path. Modelled on the N face of the entrance box (F01 room 1042, x -2..5, y 13..21). Look [seen sv 2026-07, sv_main_door_n/detail]: cream walls, one bay 3.5 m wide with 4 glazed leaves (0.75 m) in dark frames, recessed 0.6 m, dark glass sidelight left, no transom, no steps (level apron falling to the lidar grade), sloped dark-brown canopy with deep fascia, brown roof slab. Box size, bay width, bay position along the wall, canopy depth, opener (none modelled): [inferred]; the photospheres' true camera position is unverified (URL echoes the requested viewpoint), so cmp is by eye.
- E wing E face: node (44.6, -10.1) at the S corner of the E wing, on the raised walk. Door shifted to u 0.5-2.9 of that face; 2 leaves, 1 step up from the deck (z -0.3), rails [position inferred, look inferred; no exterior photo].
- Not modelled: node (1.0, 13.1) on the N band wall inside the entrance box (interior door; no photo); node (58.1, -2.1) level 0, 13 m E of the E wing on the walk (neighbour or stair; no photo).

## Still [inferred] (no photo)

E wing door, B1 door, S face window shape and its blank lower storey, W face below the roof, B1/deck. The chiller yard S of
the tower (x -31..-1, y -19..-32, aerial 2026) is outdoor plant outside the footprint: not modelled.
