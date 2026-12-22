# EDC reference pack

Education Classroom Block ("Education Block" in OSM), University of Calgary, building 11.
Built in the late 1960s with the Education Tower (EDT, building 19), which stands NE of it.
Werklund School of Education. Architect and exact year not found.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen. View-only photos are marked (vo).

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973050
(51.076837, -114.1265308). z = 0 is the ground floor (01), LiDAR ground +0.1 m all round.
Rebuilt on archkit (was modelkit); the old script is in git history.

## Photos

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/ref1_aerial_qyd.jpg | CC BY 2.5 | SW + SE faces and roof; oblique winter aerial from the SSW | Plain cream upper box, flat roof, one white-walled penthouse near the SE end, Education Tower behind |
| ../refs/view_only/vo_esri_aerial.jpg (vo) | Esri, view only | Roof, top-down | Gravel roof with seam lines, white parapet coping, link roof to EDT on the NE face near the N corner |
| ../refs/view_only/vo_esri_wide.jpg (vo) | Esri, view only | Roof, top-down, 180 x 180 m at 0.15 m/px, morning sun from the ESE | Penthouse 16.3 x 7.7 m, long side across the building, gravel top, centre (4.4, -29.3); shadows of the penthouse (3.8 m) and of the SW parapet on the lawn (~16 m) |
| ../refs/view_only/vo_anc_drone.jpg (vo) | UCalgary, all rights reserved | Drone pano from the NE over the Education Tower | NE face: cream precast with close vertical pilasters, no windows; dark recessed base next to the tower link; roof seams |
| ../refs/view_only/vo_flickr_97067591.jpg (vo) | All rights reserved | SW face from the SW parking, sunset | Vertical pilasters, a group of 4 tall slot windows over both upper storeys, glazed entrance under the box |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| SW (long) | 1 (ref1, far) | 1 (flickr, identity probable) |
| SE (short) | 1 (ref1, far) | 1 (sv_SEface) |
| NE (long) | 0 | 5 (sv_link_E, sv_link_E2, sv_Eface, sv_N, EDT sv_sw) |
| NW (short) | 0 | 1 (sv_NW, trees) |
| Roof | 1 (ref1) | 3 (City aerial Sep 2026, Esri x2) |

Searched (pass 1): Commons categories and full text, Daderot set, Flickr web search, UCalgary
facilities, Taylor Institute, history and news pages. Pass 2: Commons geosearch (250 m: no EDC
exterior), UCalgary facilities and ancillary "Education Block" pages (drone pano), Werklund news
(time-lapse thumbnail shows EEEL, not EDC), firealarmpedia (no photo), KartaView (28 photos within
150 m, none shows EDC), Flickr web search (unrelated results), Esri World Imagery. City of Calgary
"3D Buildings - Citywide" has no structure for EDC (only EDT struct 1383024: ground 1107.5,
roof 1161.3, and a 9.5 m structure 4893 north of the N corner).

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py EDC`. Source `data/EDC.json` (UCalgary wayfinding).

| Level | Area m2 | IoU outline/OSM | Use |
|---|---|---|---|
| B1 | 2993 | 0.959 | basement, not modelled (extends N under the plaza, tunnel) |
| 01 | 2439 | 0.819 (footprint 0.979) | ground floor recessed 3-4 m on SW, SE, NE; walls of the ground storey [plan] |
| 02 | 2980 | 0.979 | full rectangle 70.8 x 42.3 m, axis 29.5 deg; upper box [plan] |
| 03 | 2980 | 0.979 | same as 02 [plan] |
| 04 | 127 | 0.043 | penthouse outline. Vertex mean (7.5, -32.1). Shape and angle match the satellite (16.3 x 7.7 m). Used as it is: the City aerial of Sep 2026 agrees within 1 m |

## Heights ([lidar] NRCan HRDEM 1 m DSM/DTM, 2020; `lidar_heights.py EDC`, saved in refs/view_only/)

Datum 1107.75 m asl (10th pct of ground outside the walls); ground +0.0..+0.1 on all sides.
Roof levels above datum: 13.5 m (2472 m2, main roof) and 16.5 m (131 m2, penthouse, 99th pct 16.5).
Model: ZR 13.4, penthouse top 16.4 (the old build had 12.5 / 15.5 [inferred]; LiDAR replaces them).
Roof grid is flat 13.4-13.6 everywhere; penthouse block x 3..15, y -26..-32 (cells 16.3-16.4).

## Massing and facades (rebuilt 2026-12-21; sv = Street View Jul 2026, sat = City aerial Sep 2026)

- Ground floor 01, z 0-4.5, on the F01 outline [plan], 2.6 m behind the box: dark grey-brown brick, full-height slits 0.4 m wide
  every 2 m with a light pane at head and foot [seen sv_link_E, EDT sv_sw, sv_SEface]. No slits north of the link, a louvre
  there [seen sv_N]. Slits on NW and SW [inferred].
- Facade grid: piers 1.6 m wide, 5 or 6 panels of 1.4 m between them. NE from the E corner 5, 6, 6, 6, 6, 5, 5; SE from the S corner
  5, 6, 6, 5. It fits every visible pier edge within 11 px of 1280 in five Street View shots and closes on the 70.8 x 42.3 m
  outline [seen]. NW and SW mirror them [inferred]; the SW coping step in sat falls on the predicted entrance bay.
- Piers run from the ground into the box, with a capital 0.12 m proud up to z 6.4 [seen sv_SEface, sv_sw].
- Panels: tilted fields, set back at the head and proud at the foot, smooth 0.7 m top band, 0.6 m foot band, straight
  parapet [seen sv_SEface, sv_N, sv_Eface]. The depths (0.12 and 0.15 m) are by eye.
- Glazed slots: one group of 4 above the SE entrance (3 seen in sv_SEface, a tree hides the 4th [inferred]) and one group of 4 above
  the SW main entrance [seen vo flickr, undated; not visible in any photo since 2020]. All other bays are blind.
- NE panels behind the link of EDT are flat: hidden.
- Parapet 0.6 m, white coping 0.6 m wide; it steps out 0.3 m over the SW entrance bay [sat]. Neutral grey gravel with raised white
  joint strips (2 long, 3 across), hatch and vents [sat]. The strip height (0.12 m) is [inferred].
- Penthouse z 13.4-16.4 on the F04 corners, no recentring: they match sat within 1 m (the older Esri overlay was 2.9 m off).
  Cream walls [seen ref1, old]; no newer source shows them.
- SE side: fieldstone terrace wall with concrete cap, slatted dark rail on its return, ramp, generator and fenced yard
  [seen sv_SEface; positions sat and LiDAR steps]. NW side: low fieldstone garden wall [seen sv_NW], length by eye.
- Link to the Education Tower: ground half only, unchanged in this round; it belongs with EDT.

## Cameras

ref1: fitted from 6 points (3 roof corners, 2 soffit corners, penthouse top centre, now
(7.5, -30.1, 16.4)), rms 7.5 px. The view is near-affine, so lens/distance come from the guess.

## Entrances (archkit `ak.entrance`)

Street View (view only, UC Geospatial, Jul 2026, viewed 2026-12-10): `refs/view_only/SHOTS.md`, shots sv_*. Tag [seen sv 2026-07].
OSM entrance nodes (`osm_doors.py EDC`; node ids not available, Overpass blocked), model-frame positions [osm]:

| Node pos | Tags | Model |
|---|---|---|
| (-30.7, -6.6) | door=hinged, wheelchair=yes, level 0 | MAIN entrance, SW face, 2 leaves, dark recess, silver frame. Position [osm]; look [inferred]: trees hide it in sv_SW (glazed doors in a dark recess under the box, two waste bins left: [seen], faint). Glass, leaf count, canopy [inferred] |
| (10.8, 22.3) | door=double, wheelchair=yes, level 0 | Link outer face (NE), brass-frame double door [seen sv 2026-07 sv_N]: 2 leaves each with upper and lower glass panel, dark fixed glass above, brick-tile piers 2.5 m wide each side, thin flat canopy slab at 3.3 m, low black-framed glazing beside, no steps. Position [osm] +-2 m; the link is 8 m deep so its face reaches the node [seen]. Face orientation: in sv_N it faces the camera (N), the model keeps the EDC grid (NE) [inferred]. The 4-storey dark curtain wall above is EDT, not modelled |
| (10.5, 11.6) | door=double, wheelchair=limited, level 0 | on the EDC face, inside the link: not modelled separately |
| (20.0, 16.8) | door=double | EDT yard, 9 m off the link face: not modelled |
| none in OSM, about (9, -42) | not in OSM | SE recess (plan notch, 4.8 m wide): two door pairs with light frames, glazed panel between them [seen sv 2026-07 sv_SEface] |
| none in OSM, about (20, -37) | not in OSM | SE dock bay: dark loading door and dark service doors at its right end [seen sv 2026-07 sv_SEface]; position +-1 m, z [inferred] |
| none in OSM, (8.9, 7.1) | not in OSM | dark double door in the cream return wall beside the link, facing SE [seen sv 2026-07 EDT sv_sw]; may be the OSM node (10.5, 11.6) |
| none in OSM, SE side of the link | not in OSM | Two glass door sets at the ends of a wood-slat screen wall [seen sv 2026-07 sv_link_E, sv_link_E2: small and distant, leaf count and frame colour not resolvable: single leaf, black frame [inferred]] |

Cameras `ent_sw`, `ent_link`, `ent_se`, `ent_dock`; view-only cameras `sv_SEface`, `sv_link_E`, `sv_sw`, `sv_N`, `sv_Eface`, fitted to the pier edges. Before/after cmp of
the link entrance: `renders/cmp_ent_link_before_after.jpg` (left old, right new).

## Colours

- Precast: cf_precast_cream, tint (0.95, 0.97, 0.9); sunlit photo (180, 180, 150) [seen sv_SEface].
- Brick: cf_brick_buff, tint (0.5, 0.56, 0.6): half as bright as the precast in the same shade [seen EDT sv_sw: (44, 44, 36) to (88, 87, 69)].
- Roof: cf_aggregate, tint (0.9, 0.96, 0.99) [sat].

## Known gaps / still [inferred]

SW main door look (spruces and crab-apples hide the whole face in every Street View pano; three more viewpoints tried on 2026-12-21 have none),
NW upper wall and slits, SW slits, loading door size, SE service doors +-1 m, penthouse walls.
The link half still repeats the doors that models/EDT builds; its SE face stands at u 47 m, 3 m before the pier where the real one is.
