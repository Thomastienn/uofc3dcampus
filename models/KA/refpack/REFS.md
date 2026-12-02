# KA: Kananaskis Hall, reference pack

No floor plan exists in `data/`. Footprint: OSM way/25619423 (`refpack/osm.json`), tags
`building:levels=7`, `height=25`.

## Frame and heights

- Origin: vertex mean of the OSM ring. z = 0 is the viewer's ground at the origin (no base in
  `data/terrain.json`). Viewer ground along the ring runs -0.51 to +0.07 m; walls go down to -0.81.
- [DSM] NRCan HRDEM 1 m surface minus terrain (LiDAR): wing roofs 21 m, hexagonal centre 25 m,
  penthouse on it 26.8 m, small plant up to about 29 m. OSM `height=25` matches the centre, not the wings.

## What each part rests on

| Part | Status |
|---|---|
| Y plan: three wings and a hexagonal centre | [seen] aerial, OSM, DSM |
| Courtyard face: pier-and-spandrel frame, one wide window per bay, 7 window rows over a low basement row | [seen] ref1, vo_ucal_ka_exterior |
| Bay count per wing face (OSM length / 3.75 m) | [inferred] |
| Tan precast colour | [seen] vo_ucal_ka_exterior (2020s; ref1 of 2006 looks whiter) |
| Red / dark / teal panel strip on one junction face and one wing end | [seen] vo_ucal_ka_exterior, vo_ucal_first_year_tours |
| Same strip on the other junction faces and wing ends | [inferred] |
| Panel colour order | [inferred] |
| Entry door and canopy on the east junction | door [seen] ref1; which junction ref1 shows is [inferred] (the three are alike) |
| Hex centre above the wing roofs, openings near its top | [seen] ref1 (lattice screen), vo_ucal_ka_exterior (louvre slots; modelled) |
| Penthouse and roof plant sizes | [seen] DSM, Esri aerial; boxes are simplified |
| Faces not in any photo (west, north) | [inferred] copies of the seen faces |

## Camera

`ref1_grizzwald`: least-squares fit on 6 points (wing roof corners, junction corners, door foot,
right wing foot) with eye height fixed at 1.6 m, rms 6.9 px at 768 x 576. The photo's junction is
taken to be the east one. Wing roof heights from the DSM agree with the photo within that error.

## Known simplifications

Window mullions come from the `curtain_grey` tile. The 2006 lattice screen, roof pipes, canopy
posts and the small wall steps at the wing ends are not modelled. RU reuses this file's `hall()`.
