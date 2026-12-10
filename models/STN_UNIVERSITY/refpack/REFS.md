# STN_UNIVERSITY reference pack: University CTrain station

Island platform in the median of Crowchild Trail NW, beside the University of Calgary campus,
with a pedestrian bridge over both carriageways (campus spiral ramp and stairs to the west,
stairs and a ramp to University Heights to the east). Opened 1987.

Tags: [osm] from OpenStreetMap, [seen] in a photo, [inferred] deduced, not seen.

## OpenStreetMap (ODbL, (c) OpenStreetMap contributors)

Raw Overpass results, fetched 2026-11-29 (300 m and 250 m around node/6575591757):
`osm_overpass.json` (railway, public_transport, buildings, footways, steps, bridges, barriers)
and `osm_roads.json` (roads, used only to keep piers off the carriageways).

| Way | Tags | Used for |
|---|---|---|
| way/206185225 | railway=platform, name=University | platform outline; model origin = its vertex-mean centroid (51.080094, -114.123028) |
| way/197609299 | building=train_station, name=University, building:levels=2, layer=1 | headhouse length (s -7.5..32.6 along the platform) and the two-storey north part (s -7.5..14.7) |
| way/197609298 | amenity=shelter | glass waiting shelter |
| way/1329935728 | man_made=bridge, layer=1 | bridge deck outline, west landing, mid landing of the west stairs |
| way/19151036 | highway=cycleway, bridge=yes, layer=2 | bridge centre line (pier placement) |
| way/1329935727 | highway=cycleway, bridge=yes (spiral) | spiral ramp centre and radius |
| way/19151034 | highway=cycleway, ramp=yes, incline=down | east ramp |
| way/206185226 | highway=steps, bridge=yes | east stair |
| way/197609430, way/197609433, way/47470804, way/197609434 | highway=steps | west switchback stair flights |
| way/1449726003..1449726007 | barrier=fence, fence_type=railing | railings at the north end of the platform and between the tracks |
| way/1225411175, way/1225411154 | railway=light_rail | track centre lines: platform frame and the 1.5 m train envelope |
| way/1304124411, way/1287031273, way/1577015123, way/13345749 | highway=motorway(_link), Crowchild Trail | pier clearance only |

## Photos (view-only, not committed, deleted after use)

The user allowed any photo for looking and measuring. None is stored in the repo; every
photo and every cmp made from one was deleted when the model was done.

- ref1: https://commons.wikimedia.org/wiki/File:Calgary,_January_17_(2)_(32579975945).jpg
  (from the bridge looking south along the west face and the platform)
- ref2: https://commons.wikimedia.org/wiki/File:University_Ctrain_Station_Calgary.jpg
  (west face of the headhouse from across the southbound carriageway)
- Flickr 24917258@N05, "University Station - off/on southbound 201 Red Line" series (IMG_6147-6153,
  IMG_6432-6440, 2023): platform, shelters, headhouse from the south, spiral ramp
- Flickr 51035797337@N01/4523477144 "Looking east from University Station": platform end railings

## Model, per part

Levels (model z, metres): street and top of rail -0.5; platform top 0.49 (S200 floor 0.99 m
above rail, models/_transit/SOURCES.md); foundations -1.0.

- Platform: OSM outline [osm], clipped to stay 1.5 m from both track centre lines (the OSM east
  edge is only 1.0 m from the east track); concrete; yellow tactile strips along both edges [seen].
- Headhouse lower storey: brick with windows, eave 2.8 m above the platform [seen ref1, scaled
  from a pedestrian]; walls 2.6-3.0 m either side of the centre line [inferred].
- Headhouse upper storey (bridge-level concourse): overhangs the brick storey with a white
  soffit, blue vertical siding, then a glazed band with white mullions, white fascia, eave
  ~8.2 m above the platform, blue standing-seam hip roof [seen ref1, ref2]. OSM's 12.7 m width
  is taken as the roof outline; walls stay within the platform [inferred].
- West cross gable with an arched window, a third of the way from the north end [seen ref2];
  size [inferred].
- South wing: single storey, blue hip roof, eave at the soffit line [seen ref1, ref2].
- Shelter: glass box, blue hip roof [seen ref1, IMG_6152].
- Bridge: deck at z 5.6 (6.1 m above road/rail, same as the concourse floor), 1.0 m deep
  girder, 1.1 m open railings (top rail and posts). Deck height [inferred]: the
  photos give the concourse glazing at ~5 m above the platform; clearance over Crowchild was
  not verified. Piers placed between the carriageways and the tracks [inferred].
- Spiral ramp: 2 turns [seen IMG_6432 shows at least two tiers], white concrete; turn count and
  columns [inferred].
- West switchback stairs, east stair, east ramp: OSM plan positions [osm]; they run all the
  way down to the flat viewer ground. OSM step counts (16 per west flight, 22 east) suggest the
  ground beside Crowchild is 1.5-3 m higher than the road, which the flat map cannot show,
  so the flights are steeper than the real ones [inferred].
- Benches: four on the open platform south of the headhouse [inferred positions].
- Not modelled: tracks, catenary, lamp posts, small platform wind screens, help points, the
  traction substation (way/1329935729), roads, trains.

## Entrances (ak.entrance)

OSM entrance nodes within ~30 m (data/osm_paths.json), projected to (s, v); no committable eye-level photo.

| Where | OSM node(s) | Position | Look |
|---|---|---|---|
| Upper storey (concourse) N face, bridge level z 5.6, two pairs | entrance=yes, layer 1, at s -7.5, v -2.1 and v 2.8 (bridge-deck nodes meet the headhouse here) | [seen] nodes | glazed pairs with transom, silver frames [inferred] |
| South wing S end, platform level | entrance=yes, s 32.5, v 0.2 (0.7 m off the wall) | [seen] node | one glazed pair with transom [inferred] |

Cameras: renders/ent_N (from the bridge deck side), ent_S (from the platform; the shelter blocks a view
from further south). No before/after photo cmp: no committable photo of the doors exists.

## Photo pass 2026-12 (photo tags)

- [seen sv Jun-Jul 2026] Bridge, spiral ramp, west steps exist where modelled. Railings and frames are dark
  blue-grey painted pickets, not silver: all frames/railings now `cf_mullion_black`.
- [seen commons commons_University_Ctrain_Station.jpg] West brick storey: red-brown brick, dark frames, grouped
  tall panes (~2.2 m groups, now modelled), one glazed door pair near the right end of the headhouse part
  (added at s 11.3; leaf width 0.9 inferred). White fascia, blue siding, hip roofs, arched gable already matched.
- [seen commons, low confidence] Recessed balcony band with white rail cap on the north part of the west upper
  storey: modelled only as a white cap ledge (no recess).
- [inferred] N face: two bridge-level door pairs; S wing end door (dark frame, transom). No photo shows them
  (Street View of the headhouse is black or absent). Exact pane counts and positions in the brick storey.
- Checks: renders/cmp_ent_Wd.jpg (render | commons photo); Street View cam `sv_w_mid` (view-only,
  renders/view_only/) vs the west-steps pano: ramp form and rail colour match. Steps are hidden under the
  render ground (z -0.02), so not comparable.
