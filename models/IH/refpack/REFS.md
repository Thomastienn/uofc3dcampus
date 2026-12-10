# IH: International House, reference pack (archkit remodel)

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

## Remodel (archkit) additions

- Frame: `refpack/plans/outlines.json` written from refpack/osm.json (no entry in data/osm.json); origin = vertex mean of way/273190755, REMODEL lat/lon formula. Walls foot at skirt z -2.03 (see above).
- [lidar] NRCan HRDEM 1 m (2020), datum 1108.27 m asl, ground +0.2..+0.8 around: flat roof 23.5 (656 m2), i.e. 22.8 above z = 0; top 24.5 (99th pct 24.3); low roof 5.3 (22 m2) -> LOW 4.5 (old 4.0); rooftop unit about 24.3 at x -6, y -4..-8 [lidar], size [inferred]. An 8.5 m patch (40 m2) at x -14..-10, y -4..-16 is probably tree crowns (not modelled) [inferred].
- Materials: white panels cf_metal_white (tint), slate base cf_concrete_board (dark tint), roof band and stair bands cf_ribbed_dark, glazing cf_glass_blue / clear + cf_mullion_silver, roofs cf_roof_grey. Yellow rows 1-4, orange rows 5-6 as flush panels [seen]. Ledge under each window row [seen].
- Street View 2026 (view only): no name band on the wall, blank slate beside the north doors; name on a low freestanding sign (not modelled). https://www.google.com/maps/@51.0764297,-114.1328452,3a,60y,110h,87t
- Heights kept: G 4.2 [inferred], storey 2.95 [seen 6 rows], fascia 22.1 [seen], top 23.0.

## Entrances (OSM positions from data/osm_paths.json via osm_doors.py; node ids unavailable, Overpass blocked)

| Entrance | Position | Status |
|---|---|---|
| Main, SE face wall 24 | OSM entrance=main (27.0, 8.8), u 15.5 | position [osm]; double glass door, sidelights, transom, flat canopy, opener post [inferred] (render ent_main) |
| North, wall 31 corner | OSM entrance=main door=hinged (-1.9, 7.1), 1.3 m off the corner | position [osm], snapped u [inferred]; pair + canopy beside the blank slate [seen SV: doors there], leaf look [inferred] (render ent_north) |
| Not modelled | entrance=emergency (-10.1,-23.5), (-20.2, 8.8), (-20.3,-10.3); entrance=yes level 1 (-22.7,-6.2) 5.9 m off; level 0 (-38.3,-1.4) 7.8 m off, (-32.9, 32.0) 16.6 m off; 2x entrance=main level 0.5 at (-56.9,-0.3), (-60.7,-2.5) 18-22 m off, not on this building | private or off-footprint |

No free-licence photo exists: no committed ref cmp. Before/after of the main entrance: renders/cmp_ent_main_before_after.jpg (old modelkit model | archkit, same camera).

## Photo check (Mapillary, committed in refs/, CC BY-SA 4.0)

- [seen mapillary 492748925265071] NE end: pale grey concrete columns (about 1 m, square and slanted) and pale soffit under the cantilever; model now pale, columns 0.8 m. Slanted columns not modelled. Upper volume there reads dark blue-grey panels with lilac window frames, unlike the white bands modelled elsewhere: kept white [inferred], one face only.
- [seen mapillary 1128408497662708] SE-wing ground floor: dark 2-row glass ribbon over a 0.8 m pale concrete plinth, pale grey fascia; model glass_runs now matches (dark glass, 0.8 m plinth, pale fascia). Wall index not matched, so applied to all glazed runs [low confidence].
- Street View: all IH tiles 403; no door photo exists. Both entrances, door leaves, frame, canopy, transom, steps, ramp stay [inferred]. No ent_main sv_cam view set (no main-door SV URL). The existing SV 2026 note (north pair, blank slate) is unchanged.
