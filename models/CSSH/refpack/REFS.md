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

- **Roof** [seen, lidar]: arch from the north deck level over a ridge to a south eave. 7 PV columns
  on silver rails with white brackets under the overhang, 3 dark units across the ridge [sat]. Ridge
  5.5 m mid-house [lidar], about 4.2 m at the west rim; eave 2.34 m over the deck at the west corner
  and deck 0.9 m (4 steps) from the 2014 SW photo, about +/- 0.3 m.
- **West** [seen]: recessed boarded end wall, boarded bump-out with a high window, grey panel and meter on its SOUTH face [seen flickr 2014] (moved from the west face), glass door south of it, tall window north of it, stairs at the SW, concrete
  ramp at the NW, black railings.
- **North** [seen]: white shell down to the deck. No openings were visible; none modelled.
- **South** [seen flickr 2014]: long closed run of weathered silver-brown vertical boards, NO windows (the two
  windows from the 2011 rendering were removed), one glazed door pair (2 leaves, thin silver frame, no
  transom, no canopy) at the far east end on plan segment 3 (u 1.3..3.1), grey-weathered horizontal deck skirt,
  short railing at the east end. Board texture in the model is horizontal (tool limit), colour only matched.
- **East** [seen, 2011]: recessed cedar end wall and bump-out (floor plan) with a tall narrow window
  mid-box, a square window north of it and a door south of it, from the 2011 Solar Decathlon photos.
  Not checked against a recent photo.
- **Footprint** [plan]: end walls, bump-outs and the curved north and south walls follow the floor
  plan outline. Roof extent follows the aerial.
- **Review 2026-12-03**: render from the Flickr SW viewpoint and a top view checked side by side
  against the photo and the aerial (view-only, renders/view_only/). Door sills raised 2 cm off the deck
  (z-fight fix). Hi tier 3572 -> 1888 tris (redo from the 2026-12-02 version).
- **Ground** [seen]: the 6 pale strips are visible from above only. Their use and height are
  unknown; they are drawn as flat slabs.

## Left out

Name sign and logo, shrubs, temporary fencing and bins, rafter tails, lamp and alarm bell.

## Notes

- Plan outline against OSM: IoU 0.77. The OSM ring has no end notches and a straight south edge.
  The plan outline matches the aerial roof width, so it was used.
- The model's z = 0 is the ground; the interior floor is the deck at 0.9 m.
- The trim sheet has no wood tile. `concrete_board` tinted brown stands in (turned a quarter for
  vertical boards). PV modules use the `glass_black` swatch.
- QA (`qa_check.py --profile game`, hi tier, 2026-12-03): accepted findings: UV overlap (shared trim
  sheet), hidden back-to-back faces, glass and PV panels standing off their frames/rails (reported as
  floating), 3 inconsistent-winding edges on the shared `ak.stairs` steps, 1 coplanar tri pair inside
  the west/east cedar end-wall n-gon.

## Entrances (ak.entrance)

- No OSM entrance node on the house (nearest: a private staircase 16 m away). Three doors from the
  photo notes above, all modelled with `ak.entrance` (hole in the boards / cedar wall, 12 cm recess):
  S glazed pair [seen flickr 2014, far east end], W single glazed door in the recessed end
  wall [seen, 2014 SW photo], E single glazed door [seen, 2011 elevation]. Leaf width 0.8 m [inferred, photo foreshortened]; frame silver, no transom [seen flickr 2014]; handles [inferred]. Door sills 2 cm over the deck.
- Cameras `ent_S` (before/after: `renders/ent_S_before_after.jpg`), `ent_W`, `ent_E`. No web search.

## Still [inferred] (no photo shows it)
- E door, E bump-out window positions, north faces, leaf widths, door handles, exact S door pair u position.
- No Street View, Commons or Mapillary imagery exists for CSSH, so no sv_cam view and no committed photos.
  renders/ent_S_before_after.jpg: left = after (ent_S camera moved to the east end), right = before.
