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

## Photos

`refs/`: the two free Wikimedia photos (2005 and Jan 2017). `refs/view_only/` (git-ignored, list in SHOTS.md):
Street View Jun-Jul 2026, Flickr Jun 2023 and Jun 2026, City aerial Sep 2026.

- ref1: https://commons.wikimedia.org/wiki/File:Calgary,_January_17_(2)_(32579975945).jpg
  (from the bridge looking south along the west face and the platform)
- ref2: https://commons.wikimedia.org/wiki/File:University_Ctrain_Station_Calgary.jpg
  (west face of the headhouse from across the southbound carriageway)
- Flickr 24917258@N05, "University Station - off/on southbound 201 Red Line" series (IMG_6147-6153,
  IMG_6432-6440, 2023): platform, shelters, headhouse from the south, spiral ramp
- Flickr 51035797337@N01/4523477144 "Looking east from University Station": platform end railings

## Model, per part (remodel 2026-12-21)

Levels (model z, metres): street and top of rail -0.5; platform top 0.49 (S200 floor 0.99 m
above rail, models/_transit/SOURCES.md); foundations -1.0.

How it was measured: NRCan LiDAR 2020 (1 m) for heights; a camera fitted to 7 roof corners of the 2005 west photo
(residual ~2 px), which then gives the platform at z 0.5 and every post and band of the west face; the City aerial of
Sep 2026 for the roof plan.

| Part | Now | Source |
|---|---|---|
| Headhouse roof | hip 22.2 x 12.7 m, eave 8.25, ridge 10.35; cross gables 7 m wide on the W, E and N sides; two vents on the N gable | [seen aerial, Sep 2026] [lidar] |
| Second hip | 7.5 m wide, same eave, runs 5.9 m further south | [seen aerial Sep 2026, IMG_6149 Jun 2023] [lidar] |
| Wing roof | eave 3.7, ridge 5.3, small gable at the south end; drawn 7.7 m wide (OSM 8.7) to clear the train envelope | [seen aerial, IMG_6149] [lidar] |
| Low shed roof with white edges between the two | s 17.4-19.9 | [seen 2005, Jan 2017] |
| Roof colour | pale blue-grey ribbed metal | [seen aerial Sep 2026, IMG_6149 Jun 2023] |
| Upper storey walls | dark blue ribbed siding, small white panes (0.72 x 0.56 m) between slate posts, white band and fascia | [seen 2005, Jan 2017]; the south face still so in Jun 2023 (IMG_6149) |
| West bay | 6.3 m wide, arched window with fan bars, a two-pane window each side, ribbed base, white cap | [seen 2005]; its gable [seen aerial Sep 2026] |
| East bay | as the west bay | gable [seen aerial]; bay [inferred] |
| North gable wall | plain white | [inferred] |
| Brick storey, west | posts every 2.9 m; bays in BAYS (build.py): brick, windows, two display cases, glazed door, grey service door, stepped sill | rhythm [seen 2005, Jan 2017]; panes, sill panels, doors, cases [seen IMG_8871-8873, Jun 2026], wing [seen IMG_6437, Jun 2023] |
| Brick storey, east | as the west side | [inferred]; glass and a door there are seen through the west window in IMG_8872 |
| Shelter | 8.6 x 2.4 m at s 37.9-46.5 [osm, aerial Sep 2026], curved ribbed roof, silver posts, clear walls (drawn as open frames), bench | [seen IMG_8874, IMG_8876, Jun 2026; aerial Sep 2026]; the blue hip roof of 2017 is gone |
| Bridge | solid concrete parapets with a thin rail; glass screen with the station name above the platform | [seen IMG_8870 Jun 2026]; letters after "UNI" and the screen's west end [inferred] |
| West landing | portal of square piers with a deep beam, steps with three pipe rails, stair up to a half-height loop (z 2.6) and back to the deck, concrete newels | [seen sv_w_mid_ne Jun 2026, aerial Sep 2026] [osm] [lidar]; the old model had the two flights the wrong way round |
| Spiral ramp | 2 turns, 2.7 m wide, four pairs of piers inside the ring standing above the ramp | [seen aerial, sv_w_mid Jun 2026]; turn count [lidar: 2.4-3 m per turn] |
| Railings | blue-grey vertical pickets, drawn 0.17 m apart (real ~0.12 m), 1.1 m high | [seen sv_w_mid_ne Jun 2026] |
| East stair and ramp | end at z 1.0: the street there is higher than Crowchild | [lidar] |

- Deck height stays 5.6, flat; LiDAR gives 4.9 at the ends and 5.55 in the middle.
- Steps down to the campus path end at z -1.6 (LiDAR -2.1): the map's ground is higher there.
- Platform: OSM outline [osm], clipped to stay 1.5 m from both track centre lines; yellow tactile strips [seen].
- Not modelled: tracks, catenary and its poles, cabinets by the west track, river-stone slope, ticket machines and
  validators (inside the headhouse, no photo), the lift and inner stair, wall lamps (only in photos before 2012), the
  traction substation (way/1329935729), roads, trains. No clock is seen in any photo.

## Platform furniture and ends (furniture.py, 2026-12-23)

Positions: City aerial of 16-18 Sep 2026 (0.094 m/px) turned into the (s, v) frame of build.py, 0.6 m taken off v because the
aerial shows both tracks that much further east than OSM. Heights from shadows: they point due north (solar noon, sun at 41 degrees).
Looks: Flickr, Andy E. Nystrom, 24917258@N05 (view only): IMG_6145 (53083060872), 6147, 6148 (53084121488), 6150 (53084121428),
6152 (53084121013), 6153 of 13 Jun 2023; IMG_8466 (55573205064), 8467, 8869 (55573454025), 8870, 8874, 8876, 8877 of Jun 2026.

| Item | Where | Source |
|---|---|---|
| Seven cluster light poles, 4.55 m, two lamp arms, navy feet | s -25.8, -18.3, 35.9, 48.3, 55.3, 62.8, 70.1 | [seen aerial, IMG_6148, 8870, 8876] |
| Speaker or camera on the mast | s -25.8, 48.3, 55.3 | [seen IMG_8870, 8876, 6147] |
| Next-train display, two six-sided boxes each | s -18.3, 35.9 | [seen aerial, IMG_8874]; screens and text (Tuscany, Somerset, the Red Line's ends) [inferred] |
| Name signs, navy, white "University", ring, red foot strip | s -17, 34.6, 61.5, 71.4 | [seen IMG_6147, 6148, 8874; shadows and top edges in the aerial]; the symbol in the ring is unread |
| Information stands with "?" | s 59.9-62.2 (two bays), -20.6..-19.7 | [seen IMG_6148, 6149, 8870]; map and text simplified |
| "Help" panel | s 63.4, v -1 | [seen IMG_6145, 6147] |
| Slatted benches with hoops | s 64.9, 68.0 | [seen IMG_6145, 6147, aerial] |
| Blue recycling bins, round garbage bins | s -19.1, 35.2, 49.1, 70.8; 36.8, 50 | [seen IMG_6153, 8874, 8876, aerial] |
| Stainless cabinet, 2 m | s 51.6-53.6 | [seen IMG_6152, aerial] |
| Tactile strip 0.75 m; slab joints; five iron covers | edges | [seen IMG_6148, 6433, aerial]; joint spacing [inferred] |
| Corner posts with dome cameras | s -29, 75.4 | north-east one [seen IMG_8870], the others by their shadows |
| Lights under the eaves | both brick walls | west [seen IMG_8466, 8872], east [inferred] |
| North end: landing, four gates, stair, ramp of 15.4 m, kiosk | s -46.4..-29.3 | [seen IMG_8868, 8869, aerial]; gates [osm nodes 13297283740-43] |
| South end: landing, gates, stair 4 m wide, ramp with yellow strips, cabinet | s 75.7..94 | [seen aerial]; gate count and railing look [inferred from the north end] |
| "No Entry" and "Emergency Exit" signs | gates | [seen IMG_8869] and Flickr 4523477144 (2010) |
| Barrier beside southbound Crowchild | v -8.75 | [seen aerial, refs/commons_2017_bridge_south.jpg] |
| Wire fence beside northbound, posts 3.1 m, on a low wall north of the bridge | v 11.1 to 10.1 | [seen aerial, IMG_6147, 8868]; between s -18 and 20 [inferred] |

## Entrances (ak.entrance)

| Where | Source | Position | Look |
|---|---|---|---|
| Upper storey N face, bridge level z 5.6, two pairs | OSM entrance=yes, layer 1 | s -7.2, v -2.1 and 2.8 [seen] nodes | glazed pairs, white frames [inferred] |
| Wing S end, platform level | OSM entrance=yes at s 32.5, under the eave | wall at s 29.1 [seen Jan 2017: eave runs 3.7 m past the last post] | one glazed pair with transom [inferred] |
| Brick storey W, bay s 5.4-8.2 | IMG_8871, Jun 2026 | [seen]; moved from s 11.3, where every photo shows brick | glazed leaf with kick panel [seen], pair [inferred] |
| Brick storey W, bay s 11.1-14.1 | IMG_8872, Jun 2026 | south end of the bay [seen] | grey single door [seen] |
| Brick storey E, both | mirrored | [inferred] | [inferred] |

Views: `ref1_bridge_s`, `ref2_west`, `img_*`, `sv_*` and `aerial` in build.py (renders/view_only/).

Ground check (`npm run check:ground`): float 0.28 m; sink 1.01 m at the platform's north end, where the map's 16 m
terrain stands at z 1.02 and LiDAR reads 0.25 or less. That is a terrain fault; before the remodel the worst sink was 1.98 m.
