# MEB reference pack

Mechanical Engineering Building (MEB, building 6, 40 Research Place NW), University of Calgary.
Built 1978 by Petro-Canada in the University Research Park and later donated to the university
(~60 000 sq ft); houses Mechanical and Manufacturing Engineering (Schulich). Renovated 1998 and 2018.

Marks: **[seen]** = visible in a listed photo (all photos are view-only, see `../refs/SOURCES.md`),
**[plan]** = read from the floor plans in `plans/`, **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/23647433
(51.0822312, -114.1304339). z = 0 = L1 floor.

## Photos

No committable exterior photo exists that we could find (see `../refs/SOURCES.md`). View only:
`uc_hero.jpg` (UCalgary, S face of the west block from SE) and `sat_z19.jpg` (Esri, roof).

## Plans and placement

- F01 matches OSM (IoU 0.92). **F02-F07 sheets are misplaced** (IoU 0.16 down to 0.002): same
  shape and scale, shifted north-east. Offsets found by matching corners to F01/OSM:
  F02 (+2, -12.5) m, F03-F05 (-6, -13.5) m, F06/F07 (-6, -12.5) m (to apply to the plotted
  outlines). F06 and F07 sheets have a different mpp; their sizes are only approximate.
- F01: stepped bar (W-E, south face stepping south toward the E) plus a N-S wing along the E
  (x 29..46, y -19..39). [plan]
- F02: bar plus the S end of the wing (offices over the lab). [plan]
- F03-F05: bar only, east end stepping over the SW corner of the wing to x 33. [plan]
- F06: west block (x -30..-3) plus a narrow service strip over the E end. [plan]
- F07: small room (~19 x 9 m) over the bar centre; the satellite shows rooftop mechanical units
  there. Modelled as a 4 m mechanical penthouse on the L5 roof. [plan, height inferred]
- M1: mezzanine inside L1, no exterior effect.

## Heights

- Storey 4.0 m (L1-L6), parapet 0.6 m. [inferred from 1978 lab building, photo proportions]
- Bar L1-L5 to z 20; L6 west block to z 24; penthouse z 20-24; wing 8.0 m (double-height lab
  plus L2 offices at its S end). [plan + inferred heights]
- Site slopes: L2 is at grade at the S entrance ("L2 exterior" photo), L1 is exposed on the N
  (parking) and E (loading yard). [seen (S), inferred (N/E)] The model keeps z = 0 at L1 and adds
  a concrete grade terrace in front of the S entrance.

## Faces

- **S face, west block**: beige precast panels with dark ribbon windows, projecting precast bays;
  glazed L2 lobby under a red portal frame. [seen, view-only] Tiles: `ribbon_window` tinted
  beige, `storefront`, red = tinted `neutral`.
- **S face, stepped east part**: same precast/ribbon system. [seen partially in uc_hero, rest inferred]
- **N face, W face**: same system. [inferred]
- **E lab wing**: blank beige precast, ribbon windows on the 2 storeys at its S end, two loading
  doors on the E face (service yard with vehicles on the satellite). [roof seen on satellite,
  walls inferred]
- **Roofs**: light grey membrane on all levels [seen, satellite]; rooftop units shown as the
  penthouse box [inferred simplification].

## Not modelled

Projecting precast bays and chamfered corners (too small), stair towers, exhaust stack, the
F01 link stub north of x -6..-3 (not in OSM).
