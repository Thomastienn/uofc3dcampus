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
  (2026, NE gable and SE end at sunset, which makes the glass look yellow; platform with a train), "Calgary, September 2015 (40)"
  (2015, platform and canopy from the NE bridge, looking NW); Esri World Imagery tiles (z19) for the roof
  plan, bridge, ramp and stair layout.
- Siemens S200 data sheet (via `models/_transit/SOURCES.md`): floor 0.99 m over top of rail.

- **Street View, Jul 2026** (view-only, `refs/view_only/SHOTS.md`, sv_*): both long faces, SE end, canopy, lift tower, NE
  stair. The panos carry position, heading, pitch and fov, so points were measured by meeting the pixel ray with a wall
  plane. Same points from two panos agree within 0.2 m, and the hall corners land on the OSM building within 0.3 m.
- **City of Calgary aerial, 16-18 Sep 2026**, turned into the station frame (view-only): roofs, plaza, rooflights.
- **LiDAR**, NRCan HRDEM 1 m, 2020: heights, z = elevation - 1107.63 (top of rail 1107.13 = -0.5).

Which source wins: 2026 photos and aerial over 2006 / 2015 photos. From 2006 only: the bridge door leaves (commons_ctrain1.jpg;
the same portal stands in 2026).

## Changed 2026-12-21 (remodel)

| Before | Now | Source |
|---|---|---|
| teal barrel-vault canopy | flat grey canopy, glass edge strips, 2 raised glass rooflights and 2 flat ones | aerial Sep 2026, sv_NE_canopy, sv_SW_canopy |
| simple gable with yellow panels, apex 16.37 | stepped glass gable with a ring, louvred centre bay, apex 15.0 | sv_NE_gable, sv_SE_plaza, lidar |
| glass down to the platform at the SE end | granite with pale bands and squares, sloping edge along the escalators, drain slots, window; SE bay with louvres, landing and stair | sv_NE_A, sv_NE_wall, sv_SW_wall, sv_SE_plaza |
| bridge runs into the hall | white plaza deck with round SE end and corner slabs, corbel, twin-column piers | sv_SE_plaza, sv_NE_B, aerial |
| grey box over T | removed; round concrete shaft at the SE end | aerial, sv_SE_plaza |
| glass lift tower | granite and teal glass tower with a ledge | sv_NE_lift |
| teal two-bar railings | grey railings with uprights, white kerbs, lamps | sv_NE_B, sv_NE_stair |
| steel gable portico at the doors | removed, gone in 2026 | sv_NE_gable, sv_SE_plaza |
| deck at z 6.7 | deck at z 5.9 | sv_NE_B, lidar |

## Changed 2026-12-23 (platform furniture)

Street View Jul 2026, panos 06daI0AffwDrMnTd_LHCXA (NE) and 3N3--JPEADsSAuvC-awkZQ (SW), at narrow fields of view; positions along u from the
City aerial of Sep 2026 turned into the station frame.

| Added | Basis |
|---|---|
| navy sign bands between the canopy columns, some lettered Brentwood or Exit | [seen]; which bay says what [inferred] |
| navy name boards on two posts across the tracks | SW side at u -51, -25, 1 [seen aerial]; NE at u 0 [seen], -25 and -51 [inferred, in shadow] |
| map boards under a navy head at u -74 and -31; cabinets at u -45 | [seen aerial; the -31 one also in Street View] |
| twin lamps on the open NW end, every 7.3 m, a name sign on some poles | [seen aerial, Street View]; height 5 m [inferred] |
| two displays under the canopy, blue recycling boxes and bins | [seen]; their u to about 2 m |
| bridge piers at v -55 and -71.5 (were -49, -71) | [seen] bearings from panos oYVh2edECfckPAhTOP7KgA; one ray each, about 1 m |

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
| way/1459372749 | highway=elevator | lift inside the hall, not modelled (nothing shows above the roof) |
| node/2754981751 | highway=elevator | bus-loop elevator tower |
| node/6720735370, node/6720735369 | railway=stop | (viewer puts the train there; nothing modelled) |

## Items

Platform
- Outline: NW and SE ends [OSM]; edges 1.45 m from each track centre line [OSM tracks + inferred], which
  makes it ~10 m wide vs 9.1 m in OSM, so the viewer's train meets the edge.
- Top 0.99 m over the rail (z 0.49) [S200 data sheet]; 0.6 m yellow edge strips [photo, Esri].
- Sides concrete down to z -1.0 [inferred].

- Two blue lines on the paving, SE end at the hall corner [seen aerial 2026].

Canopy
- Flat roof v +-3.8, z 3.94-4.19, glass strips on brackets to v +-4.95 [seen sv_NE_canopy, sv_SW_canopy]; extent [OSM].
  Glass edges are above 4.5 m over the rail or outside the train envelope (1.5 m).
- Rooflights at u -25.6..-13.6 and -8.3..10.4, low on the NE side, 1.4 m high on the SW side; flat ones at u -13..-8.9 and
  11..21.8 [seen aerial 2026, sv_*]. White round columns in pairs every 6 m [seen, spacing measured +-0.5 m].
- NW canopy u -65.8..-56.8: sloping glass with white bars [seen aerial 2026], height [lidar], posts [inferred].

Station hall (between the tracks); all [seen sv_NE_A, sv_NE_B, sv_NE_gable, sv_SE_plaza, sv_SW_hall]
- Hall A, u 26.2..35.2: aisle eave 4.9, clerestory 6.0-7.85, ridge 9.4, flush glass NW gable.
- Block T, u 35.2..50.8: eave 8.3, ridge 10.9; louvred monitor u 38..47.9, eave 10.65, ridge 12.0. Granite edge from
  (35.6, 1.36) to (44.6, 6.1).
- Block B, u 50.8..59.2: outer eave 11.25, step 12.3, centre bay (3.8 m wide) eave 13.75, apex 15.0. The City 3D record gives
  about 0.8 m more; LiDAR (14.9) and two photos (14.9) agree on the lower value.
- Wing C, u 59.2..62.4: eave 8.25, ridge 10.3, open porch each side; shaft 1.6 m across, top 11.1 (vent 11.9).
- Granite z 0.55 to 6.1 (T) and to the plaza deck; the SW face mirrors the NE one [seen sv_SW_wall].
- Which roof panes are glass and which are metal: aerial 2026, to about 0.5 m.

Footbridges
- Deck 4.4 m wide with kerbs [aerial 2026], walking level z 5.9, girder soffit 4.95 [sv_NE_B; lidar 6.0-6.3]. Level in the model;
  LiDAR has the SW end about 0.5 m lower.
- Plaza u 49.7..65.1, v +-7.9 [aerial 2026, sv_SE_plaza].
- Piers at v +-8.75 [seen sv_NE_gable, sv_SW_wall]; 38, 59 (NE) and -30, -49, -71, -91.3 (SW) off the OSM road centre
  lines [inferred]. Lamp positions [inferred, look seen].
- Railing uprights stand every 0.42 m, really about 0.15 m (triangle budget).
- Stairs, ramp, landings: plan [OSM], landing at half height and flight widths [inferred].
- Bus-loop lift tower 5 x 4.4 m: NE face [seen sv_NE_lift], SW face mirrored, NW face glass with the door [inferred].

## Not verified

- SW end stair layout; the pier positions marked above; NW canopy posts; SW and NW faces of the lift tower.
- Station name on both portal lintels [seen commons_ctrain1.jpg 2006, sv_NE_gable Jul 2026] and the Calgary Transit
  roundel on the SE bay [seen sv_SE_plaza, Jul 2026]; sizes measured off those pictures, 10-20 % uncertain.
- Ground is flat at z = -0.5 in the model; walls continue down to the drawn terrain.

## Entrances (ak.entrance)

OSM entrance nodes (data/osm_paths.json) within ~80 m, projected to the station frame (u, v):

| Where | OSM node(s) | Position | Look |
|---|---|---|---|
| Block B SW face, at the bridge deck (u 53.4-56.6, z 5.9) | entrance=yes, layer 1, u 55.0 v -3.8 | [seen] node on the face | [seen commons commons_ctrain1.jpg] granite portal 4.4 m wide x 3.2 m [measured sv_NE_gable], triple silver flush doors (glass upper 2/3), no transom, no steps, teal-framed glass gable each side  |
| Block B NE face, same | entrance=yes, layer 1, u 55.0 v 4.8 | [seen] node on the face | as the SW face [seen sv_NE_gable, Jul 2026: same portal and gable] |
| Hall A NW end (platform end), floor = platform | six nodes u 26.0-26.4, v -3.4 to 3.8 (one hinged, level 0) | [seen] nodes | pair in the middle + a single each side [inferred], glass in teal frames |
| Bus-loop lift tower NW face, street level | entrance=yes, u 58.4 v -51.5 (1.2 m off the face) | [inferred] | one glazed door, teal frame [inferred] |

Skipped: nodes in the hall elevator shaft (u 44-48, v 0; levels 0 and 1; interior lift doors).
Cameras: renders/ent_bridge_SW, ent_bridge_NE (eye height on the bridge), ent_hall (platform), ent_lift (street).
Render vs photo: renders/cmp_ent_bridge_SW.jpg (photo 2006). Street View cameras: `SV` in build.py.
Still [inferred]: hall A NW end doors, lift tower door, door-leaf pull/push hardware.
