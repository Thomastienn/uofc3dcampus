# AU: Aurora Hall, reference pack

No floor plan exists in `data/`. Footprint: OSM way/392876765 (`refpack/osm.json`), tags
`building:levels=9`, `height=26`.

## Frame and heights

- Origin: vertex mean of the OSM ring; z = 0 is the viewer's ground at the origin. Viewer ground
  along the ring runs -0.46 to -0.03 m; walls go down to -0.76.
- [DSM] NRCan HRDEM 1 m surface minus terrain: flat roof 26.8, central roof structure about 29.5,
  highest unit about 31.
- Level 2 at 3.2 and 8 upper storeys of 2.95: fitted to the UCalgary exterior photo (view only).

## What each part rests on

| Part | Status |
|---|---|
| Three-pointed pinwheel plan | [seen] OSM, Esri aerial, DSM |
| South-east side: red tip zone with ribbon windows on red ledges, grey panel face with punched windows, red ground floor, stair glazing with red lines, red tip face | [seen] vo_ucal_aurora_exterior, vo_ucal_aurora_2015 |
| East tip on columns over the entrance | [seen] same; column count and positions [inferred] |
| West and north sides | **[inferred]**: rotated copies of the south-east side (the footprint repeats three times). The aerial only shows red at the west tips |
| Other two tips closed down to the ground | [inferred] |
| Entrance wall and door behind the columns | [inferred] |
| Roof structure outline and heights | [seen] DSM, Esri; units simplified |

## Camera

Fitted to the view-only photo (a cropped banner, so the principal point was freed): rms about 6 px
at 1500 px wide. No free-licence photo of Aurora Hall was found, so there is no committed camera or
comparison image.
