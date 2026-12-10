# STN_BRENTWOOD reference pack (Brentwood CTrain station)

Station frame used in `build.py`: u along the platform (to the SE, bearing ~131 deg), v across
(to the NE). The model origin is the vertex-mean centroid of the platform way/206186311:
51.0871744, -114.1320980. Street and top of rail are at z = -0.5; foundations reach z = -1.0.

Marks: [OSM] footprint or position from OpenStreetMap, [3D] City of Calgary 3D Buildings,
[photo] seen in a view-only photo, [inferred] deduced, not seen.

## Sources

- OpenStreetMap (ODbL), Overpass query saved raw in `osm_overpass.json`
  (timestamp_osm_base 2026-11-29T09:34:20Z, 250 m around node/6575665571).
- City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
  saved in `calgary_3d_buildings.json`, Open Government Licence - City of Calgary.
  Ground and rooftop elevations only:
  - struct 1371964 (canopy + station hall, u -24.9..64.1): ground 1106.63 m (SE end), rooftop 1123.50 m
    at u 58.4, so the top is 16.9 m over the rail.
  - struct 1371963 (bus-loop elevator, u 54.4..64.8, v -56..-48): ground 1106.39, rooftop 1118.81 (12.4 m).
- View-only photos (looked at and measured, never committed, trashed after the build):
  Wikimedia Commons "Brentwood (C-Train) 1.jpg" and "2.jpg" (2006, bridge entrance gable; hall and
  canopy from the SW bridge), "Brentwood Station Calgary.jpg" and "Brentwood Station Calgary Train.jpg"
  (2026, hall from the SW with yellow gable panels; platform with a train), "Calgary, September 2015 (40)"
  (2015, platform and canopy from the NE bridge, looking NW); Esri World Imagery tiles (z19) for the roof
  plan, bridge, ramp and stair layout.
- Siemens S200 data sheet (via `models/_transit/SOURCES.md`): floor 0.99 m over top of rail.

## OSM ways used

| Way | Tags | Used for |
|---|---|---|
| way/206186311 | railway=platform | platform outline (u -78.5..26.2), model origin, `meta.json` "osm" |
| way/206186310 | building=train_station, 2 levels, layer 1 | station hall u 26.2..62.4, v -4.55..4.5 |
| way/206186312 | amenity=shelter | canopy extent u -26.1..26.2 |
| way/1413454049 | amenity=shelter | glass shelter on the NW extension |
| way/1225411187, way/1225411194 | railway=light_rail | track centre lines: platform edges, envelope check |
| way/206186313 | footway, bridge, layer 1 | NE footbridge centre line (u 55.0) |
| way/270483740 | footway, bridge, layer 1 | SW footbridge centre line to v -92.3 |
| way/196795534 | steps, 42 steps | NE stair down to the Crowchild ramp sidewalk; deck height |
| way/274197521 | steps, 37 steps | NE end switchback stair |
| way/274197522 | footway, bridge | NE switchback ramp (two legs, turn at u ~9) |
| way/23457818, way/1330535433 | steps, 36 steps each | bus-loop stair (two flights) |
| way/1330535424, way/270483741, way/1330535425 | steps / landing | SW end switchback stair |
| way/1459372749 | highway=elevator | elevator shaft in the hall |
| node/2754981751 | highway=elevator | bus-loop elevator tower |
| node/6720735370, node/6720735369 | railway=stop | (viewer puts the train there; nothing modelled) |

## Items

Platform
- Outline: NW and SE ends [OSM]; edges 1.45 m from each track centre line [OSM tracks + inferred], which
  makes it ~10 m wide vs 9.1 m in OSM, so the viewer's train meets the edge.
- Top 0.99 m over the rail (z 0.49) [S200 data sheet]; 0.6 m yellow edge strips [photo, Esri].
- Sides concrete down to z -1.0 [inferred].

Canopy
- Barrel vault, teal glass on teal posts, eave 3.2 m and crown 4.2 m over the platform [photo, heights
  inferred]; extent [OSM]. Edges kept 1.8 m from the tracks (envelope 1.5 m).
- NW glass shelter, 2.5 m [OSM footprint, height inferred].

Station hall (between the tracks)
- Hall A, u 26.2..42: one glass storey (4.3 m), lean-to glass roof, glass clerestory, hip roof [photo 2006,
  split point inferred from the Esri roof].
- Block T, u 42..51.3, and wing C, u 58.7..62.4: full-height glass, eave 9.4 (2.7 m over the deck), hip
  roofs [photo].
- Block B, u 51.3..58.7: gable block with the bridge entrances on the NE and SW faces, eave 12.8, apex
  16.37 [3D]; yellow panels on the gable faces [photo 2026, SW face; NE face inferred]; granite portal and
  doors [photo 2006].
- Elevator shaft with louvred top above the roof [OSM position, photo].
- Red granite base [photo].

Footbridges
- Deck 3.6 m wide [Esri, inferred], walking level z 6.7 (7.2 m over the rail) from the 42-step stair at
  ~0.172 m risers [OSM + inferred]; 0.9 m deck; clearance over rail 6.3 m.
- Open teal railings 1.2 m [photo].
- Piers at v 10.5, 38, 59.5 (NE) and -9.2, -30, -49, -71, -91.3 (SW), placed off the OSM road centre
  lines (Crowchild NB v 20, link 29, Brentwood Rd 47; SB v -17; bus loop -41, -64, -78) [inferred].
- Stairs, ramp, landings: plan [OSM], landing at half height and flight widths [inferred].
- Bus-loop elevator tower 5 x 4.4 m, glass, hip roof to 11.9 [OSM node, 3D height, size inferred].

## Not verified

- The deck level (7.2 m) rests on step counts; no photo gives a scale.
- The NE face of block B (yellow vs glass), the SW end stair layout and all pier positions.
- Ground is flat at z = -0.5 in the model; the City data shows the ground rising ~1.8 m to the NW end.

## Entrances (ak.entrance)

OSM entrance nodes (data/osm_paths.json) within ~80 m, projected to the station frame (u, v):

| Where | OSM node(s) | Position | Look |
|---|---|---|---|
| Block B SW face, at the bridge deck (u 53.8-56, z 6.7) | entrance=yes, layer 1, u 55.0 v -3.8 | [seen] node on the face | [seen commons commons_ctrain1.jpg] granite portal 4.1 m wide x 3.0 m with cornice, triple silver flush doors (glass upper 2/3), no transom, no steps, teal steel gable portico (2 posts, 2 rafters, apex node), teal-framed glass gable each side (no yellow panels on this face); portico/portal sizes measured from the photo [inferred scale] |
| Block B NE face, same | entrance=yes, layer 1, u 55.0 v 4.8 | [seen] node on the face | as the SW face [inferred: only one face is in a photo] |
| Hall A NW end (platform end), floor = platform | six nodes u 26.0-26.4, v -3.4 to 3.8 (one hinged, level 0) | [seen] nodes | pair in the middle + a single each side [inferred], glass in teal frames |
| Bus-loop lift tower NW face, street level | entrance=yes, u 58.4 v -51.5 (1.2 m off the face) | [inferred] | one glazed door, teal frame [inferred] |

Skipped: nodes in the hall elevator shaft (u 44-48, v 0; levels 0 and 1; interior lift doors).
Cameras: renders/ent_bridge_SW, ent_bridge_NE (eye height on the bridge), ent_hall (platform), ent_lift (street).
Before/after: renders/cmp_entrance_before_after.jpg; render vs photo: renders/cmp_ent_bridge_SW.jpg. Street View gave no imagery (see refs/view_only/SHOTS.md), so no sv_cam view was set.
Still [inferred]: hall A NW end doors, lift tower door, door-leaf pull/push hardware, roundel in the gable glass (not modelled), bridge rail splay, yellow panels on the NW/SE gable ends.
