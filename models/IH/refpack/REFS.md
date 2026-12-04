# IH: International House, reference pack

No floor plan exists in `data/`. Footprint: OSM way/273190755 (`refpack/osm.json`), tags
`height=23`.

## Frame and heights

- Origin: vertex mean of the OSM ring; z = 0 is the viewer's ground at the origin.
- [DSM] NRCan HRDEM 1 m surface minus terrain: one flat roof at about 22.8 over all three wings;
  low part at the south-east corner about 3-5 m.
- The viewer's 16 m terrain grid drops to -1.73 m along the south wing, while the 1 m DTM there is
  close to 0. Walls go down to -2.03 so nothing floats; in the viewer the south end shows up to
  about 1.7 m more slate base than the real building.

## What each part rests on

| Part | Status |
|---|---|
| Bent three-wing plan | [seen] OSM, Esri aerial, DSM |
| White panel bands, six upper window rows with a ledge under each, yellow panels low and orange on the top two rows, dark roof fascia | [seen] vo_ucal_ih_exterior (south and north-east wings, south-east side) |
| Curved stair glazing between those wings | [seen] same |
| Glazed ground floor, slate base at the south end, columns under the north-east end | [seen] same; extents and column positions [inferred] |
| Bay count and panel order along each wall | [inferred] |
| West wing, north-west faces, all end walls, their stone ground floor | **[inferred]**: no photo |
| Level 2 at 4.2 m, storey 2.95 m | [inferred] split of the DSM height |
| Low south-east part | [seen] DSM, aerial; its walls [inferred] |
| Photo faces mapped to the south and north-east wings | [inferred] from the facade lengths and the curve in the footprint |

2009 construction photo (view only) shows the same banding. No camera was fitted. No
free-licence photo was found, so there is no committed camera or comparison image.
No name band on the wall: the slate segment beside the north doors is blank; the name is on a low freestanding sign in front (not modelled). Google Street View 2026, view only: https://www.google.com/maps/@51.0764297,-114.1328452,3a,60y,110h,87t
