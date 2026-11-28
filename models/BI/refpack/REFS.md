# BI reference pack

Biological Sciences, University of Calgary, 507 Campus Drive NW (building 21). Original
completion June 1972 (shell of the upper 3 floors November 1972, final finishing June 1982).
Architect: D.S. Stevens & Partners. Contractor (original): Poole Construction Limited.
Source: https://www.ucalgary.ca/facilities/buildings-grounds/buildings/biological-sciences

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, +Z up, origin = vertex-mean centroid of OSM
way/4973054 (51.0799086, -114.1256809). z = 0 is the floor of level 01.

## Photos

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ../refs/ref1_qyd_aerial.jpg | Commons File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | SW and SE faces plus roof; high oblique from the SSW, ~330 px wide building at original scale | 6 window rows, cream concrete, piers, corner towers, central penthouse |
| ../refs/view_only/vo_esri_aerial.jpg | Esri World Imagery | Esri | view only | Roof, vertical | Penthouse square in the middle, duct runs, corner tower boxes |

No free ground-level photo of BI was found (Commons categories University of Calgary and
Buildings of the University of Calgary, Commons search, Flickr search, UCalgary facilities
page). The NW and NE faces are not covered by any photo.

## Plans and placement

- `plans/01-05, B1, B2`: one polygon per floor, IoU with OSM 0.91-0.96 (no placement problem).
  Floors 01-05 have the same full footprint [plan].
- `plans/P1`: penthouse 31.0 x 29.6 m square in the middle of the roof, plus the NW stair
  tower top (hexagon 7.5 x 4.5 m) [plan].
- The footprint is the OSM ring as is: a ~77 x 62 m block rotated ~30 deg (long faces NW and
  SE), with a stair tower protruding at each of the four corners [plan, seen].

## Heights

- Aerial (orthographic fit of the four roof corners and three grade points): roof about
  27-30 m above grade at the S, W and E corners; window rows every ~5 m [seen, approximate].
- 6 window rows on the SE and SW faces [seen], but plans have 5 floors above B1: B1 is read as
  exposed on the downhill SE/SW sides (the site falls east toward Campus Drive) [inferred].
- Storey 4.5 m (lab floor-to-floor) [inferred]; B1 -4.5..0, floors 01-05 0..22.5, parapet
  1.0 m [inferred], stair tower tops 25.0 [seen, approximate], penthouse 22.5..26.5 [seen, low].

## Faces

SW face (62 m)
- Cream concrete, recessed horizontal strip windows on every storey, 6 rows [seen].
- Full-height cream piers about every 6.5 m [seen, approximate spacing].
- Entrances and ground-level detail: not visible (trees) [inferred: none modelled].

SE face (77 m)
- Same as SW: 6 strip-window rows between cream piers [seen].

NW face (77 m) and NE face (62 m)
- Not seen. Same treatment as SW/SE [inferred]. The B1 row on these uphill faces may be below
  grade in reality [inferred].

Corner stair towers (4)
- Solid cream concrete, no windows, a little above the parapet [seen at W, S and E corners;
  N corner from satellite].

Roof
- Light grey membrane, cream parapet with cap [seen].
- Central square penthouse, one low storey [seen, plan]; its walls are not seen: cream precast
  [inferred]. Duct runs and small units on the roof are not modelled.

## Tiles

- `ribbon_window` x cream tint (0.98, 0.90, 0.74) for the strip windows and spandrels.
- `cream_precast` x cream tint for towers, parapet and penthouse; `cream` swatch for piers.
- `roof_membrane` for roofs. No missing tile.
