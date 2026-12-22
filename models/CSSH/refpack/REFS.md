# CSSH, Cenovus Spo'pi Solar House: reference pack

One-storey research house (University of Calgary entry in the 2011 Solar Decathlon), standing on
OSM way/270496858 beside Collegiate Place. Still present in the 2026 Google aerial layer.
Looks follow the newest imagery. All photos are view-only (see `refs/SOURCES.md`), so no photo
or comparison image is committed.

## Evidence

| Source | Date | Shows |
|---|---|---|
| Google and Esri aerials | Google layer marked 2026 | arched white roof, PV grid on the south slope, 3 dark units at the ridge, 6 pale strips south of the house |
| Google Street View from the west | marked 2023 | west end, white shell wrapping down the north side, brown boards, NW ramp, SW stairs, railings |
| Flickr photo from the SW | taken 2014 | west end detail, south wall, deck with boarded skirt, east-end glazing on the south wall |
| U.S. DOE Solar Decathlon photos of Team Canada's TRTL (https://www.flickr.com/photos/solar_decathlon/, exact photo pages not recorded) | 2011 | east end elevation (cedar bump-out, tall narrow window, square window, door), roof shell over the cedar walls |
| Green Energy Futures competition rendering (see refs/SOURCES.md) | 2011 | south wall door pair and two windows (positions approximate) |
| NRCan HRDEM LiDAR (`lidar_heights.py CSSH`) | 2020 | ridge about 5.5 m mid-house |

## Per face

- **Roof** [seen, lidar]: white arch from the north deck level over a ridge to a south eave; ridge 5.5 m mid-house [lidar],
  about 4.2 m at the west rim; deck 0.9 m (4 steps) from the 2014 SW photo, about +/- 0.3 m. Slim white rim with a grey
  galvanised lip inside it [seen flickr 2014, ideas-be 2011].
- **Solar array** [seen sat 2024-08-29, flickr 2014, ideas-be 2011]: 7 x 5 blue modules in silver frames, about 1.65 x 1 m each,
  on their own even slope of about 21 degrees, clear of the shell, up to 1.2 m past the wall at the two south corners. Two loose
  modules and a narrow dark strip north of it [sat].
- **West** [seen flickr 2014]: recessed boarded end wall; box of weathered horizontal boards with a high window, grey panel and
  meter on its WEST face; glass door south of it with a lamp above; stairs at the SW, black railings.
- **North** [seen]: white shell down to the deck. No openings were visible; none modelled.
- **South** [seen flickr 2014, ideas-be 2011, plan]: vertical boards about 0.14 m wide, silver-tan with orange-brown patches
  low down (2014); door pair at x -1.0..1.1 (gap in the plan's thick wall, same place in the 2014 photo); two square windows east
  of it, x 1.3..3.6 (2011 photos; the curve hides them in the 2014 photo). Sizes about +/- 0.2 m.
- **East** [seen ideas-be 2011]: recessed cedar end wall, box with a slot window, door south of it with a small window beside it;
  square window north of the box from the 2011 DOE photos. The weathered colour of the box is [inferred] from the west one.
- **Deck** [seen flickr 2014, sat]: straight edges with square south corners, south edge at y -7.4 (+/- 0.4 m); skirt of narrow
  horizontal slats, about 14 on the deck height.
- **Footprint** [plan]: end walls, bump-outs and the curved north and south walls follow the floor
  plan outline. Roof extent follows the aerial.
- **Review 2026-12-03**: render from the Flickr SW viewpoint and a top view checked side by side
  against the photo and the aerial (view-only, renders/view_only/). Door sills raised 2 cm off the deck
  (z-fight fix). Hi tier 3572 -> 1888 tris (redo from the 2026-12-02 version).
- **Remodel 2026-12-21**: array, vertical boards, door pair and windows, west box window side, deck shape, slats and rim
  redone from the photos above. Newest eye-level photo is still 2014: Street View has nothing, and a web search found only 2011 photos.
- **Not modelled**: the 6 white pieces of about 0.7 x 1.8 m in a row on the south deck (sat 2024-08). They have the size of
  folding tables, are absent in 2014 and no source tells their height, so they count as furniture.

## Name sign

"Cenovus Spo'pi Solar House" in black with a red square, south wall west of the door pair [seen flickr 2014; newest
eye-level photo]. Size and height by ratio against that photo (cap 0.17 m, about +/- 0.2 m).

## Left out

Shrubs, temporary fencing and bins, rafter tails, conduits and alarm bell.

## Notes

- Plan outline against OSM: IoU 0.77. The OSM ring has no end notches and a straight south edge.
  The plan outline matches the aerial roof width, so it was used.
- The model's z = 0 is the ground; the interior floor is the deck at 0.9 m.
- The library has no vertical-board or blue cell material: the boards are single strips of `cf_precast_cream` in wood tints over a
  dark ground, the modules are `cf_glass_blue` tinted blue.

## Entrances (ak.entrance)

- No OSM entrance node on the house (nearest: a private staircase 16 m away). Three doors, all `ak.entrance`, 12 cm recess, sills
  2 cm over the deck: S glazed pair in the middle of the wall [seen flickr 2014, ideas-be 2011, plan], W single glazed door [seen flickr 2014],
  E single door [seen ideas-be 2011; glass leaf inferred]. Handles [inferred].
- Cameras `ent_S` (before/after: `renders/ent_S_before_after.jpg`), `ent_W`, `ent_E`. No web search.

## Still [inferred] (no photo shows it)
- North face, door handles, E square window position, how far the boards have weathered since 2014.
- No Street View, Commons or Mapillary imagery exists for CSSH, so no sv_cam view and no committed photos.
  `renders/ent_S_before_after.jpg`: left = before 2026-12-21, right = after.
