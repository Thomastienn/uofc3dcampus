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
| SE (short) | 1 (ref1, far) | 0 |
| NE (long) | 0 | 1 (drone, far, partly hidden by EDT) |
| NW (short) | 0 | 0 |
| Roof | 1 (ref1) | 2 (Esri x2) |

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
| 04 | 127 | 0.043 | penthouse outline. Vertex mean (7.5, -32.1). Shape and angle match the satellite (16.3 x 7.7 m). An Esri overlay at 0.15 m/px puts the real box ~2.9 m W of that, so build.py recentres it (vertex mean to (4.6, -31.6), roof-box centre (4.4, -29.3)) |

## Heights ([lidar] NRCan HRDEM 1 m DSM/DTM, 2020; `lidar_heights.py EDC`, saved in refs/view_only/)

Datum 1107.75 m asl (10th pct of ground outside the walls); ground +0.0..+0.1 on all sides.
Roof levels above datum: 13.5 m (2472 m2, main roof) and 16.5 m (131 m2, penthouse, 99th pct 16.5).
Model: ZR 13.4, penthouse top 16.4 (the old build had 12.5 / 15.5 [inferred]; LiDAR replaces them).
Roof grid is flat 13.4-13.6 everywhere; penthouse block x 3..15, y -26..-32 (cells 16.3-16.4).

## Massing

(Heights below: the [lidar] section overrides the old inferred 12.5 / 15.5.)

- Ground floor 01, z 0-4.5: dark glazing on the F01 outline [plan]; glazed entrance on SW [seen]
  vo flickr; height 4.5 m [inferred].
- Columns 0.6 m every ~7 m along the outer line where 01 is recessed: SW [seen] vo flickr; spacing
  and SE/NE columns [inferred].
- Upper box 02-03, z 4.5-12.5, F02 rectangle [plan], cream precast [seen] ref1, drone. Parapet
  top 13.1 m: Esri shadow of the SW parapet ~16 m vs 3.8 m for the penthouse gives a ratio of
  4.2, consistent with 13.1 / 3.0. Storey heights 4.0 m [inferred].
- Precast pilasters 0.4 m wide, 0.3 m deep, every ~3 m on all faces, up to the coping: SW [seen]
  vo flickr, NE [seen] vo drone; SE, NW [inferred]; spacing approximate.
- Slot windows: SW face only, groups of 4 tall slots (one per pilaster bay, z 5.1-11.9) every
  6 bays [seen] vo flickr, group count [inferred]. NE face blank [seen] vo drone. SE and NW blank
  [inferred] (ref1 too far to tell).
- Parapet 0.6 m with white coping [seen] Esri; gravel roof [seen] Esri.
- Penthouse z 12.5-15.5, F04 outline placed on the Esri roof box: centre (4.4, -29.3), 16.3 x
  7.7 m, long side across the building [seen] Esri. Height 3.0 m from the Esri shadow ratio
  (above) [seen, +-0.7 m]. White walls [seen] ref1, gravel top [seen] Esri.
- Link to Education Tower: one storey (0-4.2), dark glazing, only the 4 m half nearest EDC,
  between (7.8, 6.5) and (3.6, 18.9) on the NE face [plan] F01 notch + Esri roof; height
  [inferred].
- NW face: not photographed; built like SE [inferred].

## Cameras

ref1: fitted from 6 points (3 roof corners, 2 soffit corners, penthouse top centre, now
(4.4, -29.3, 15.5)), rms 7.5 px. The view is near-affine, so lens/distance come from the guess.

## Entrances (archkit `ak.entrance`)

Street View (view only, UC Geospatial, Jul 2026, viewed 2026-12-10): `refs/view_only/SHOTS.md`, shots sv_*. Tag [seen sv 2026-07].
OSM entrance nodes (`osm_doors.py EDC`; node ids not available, Overpass blocked), model-frame positions [osm]:

| Node pos | Tags | Model |
|---|---|---|
| (-30.7, -6.6) | door=hinged, wheelchair=yes, level 0 | MAIN entrance, SW face, 2 leaves, dark recess, silver frame. Position [osm]; look [inferred]: trees hide it in sv_SW (glazed doors in a dark recess under the box, two waste bins left: [seen], faint). Glass, leaf count, canopy [inferred] |
| (10.8, 22.3) | door=double, wheelchair=yes, level 0 | Link outer face (NE), brass-frame double door [seen sv 2026-07 sv_N]: 2 leaves each with upper and lower glass panel, dark fixed glass above, brick-tile piers 2.5 m wide each side, thin flat canopy slab at 3.3 m, low black-framed glazing beside, no steps. Position [osm] +-2 m; the link is 8 m deep so its face reaches the node [seen]. Face orientation: in sv_N it faces the camera (N), the model keeps the EDC grid (NE) [inferred]. The 4-storey dark curtain wall above is EDT, not modelled |
| (10.5, 11.6) | door=double, wheelchair=limited, level 0 | on the EDC face, inside the link: not modelled separately |
| (20.0, 16.8) | door=double | EDT yard, 9 m off the link face: not modelled |
| none in OSM, about (5, -43) | not in OSM | SE alcove (plan notch, 4.8 m wide): glazed double door, silver/aluminium frames, side lights, no transom bar [seen sv 2026-07 sv_SEface]; position from bearing +-4 m [inferred] |
| none in OSM, about (14, -43) | not in OSM | SE face: dark service door, signage-free, ramp with dark rails to its left [seen sv 2026-07 sv_SEface]; position +-3 m [inferred] |
| none in OSM, SE side of the link | not in OSM | Two glass door sets at the ends of a wood-slat screen wall [seen sv 2026-07 sv_link_E, sv_link_E2: small and distant, leaf count and frame colour not resolvable: single leaf, black frame [inferred]] |

Cameras `ent_sw`, `ent_link`, `ent_se`; view-only camera `sv_N` (renders/view_only/, cmp_sv_N.jpg: model vs photo,
door sits left of its photo spot because the real face is turned toward the camera). Before/after cmp of
the link entrance: `renders/cmp_ent_link_before_after.jpg` (left old, right new).

## Facade colours and rhythm (all [seen sv 2026-07] unless marked)

- Upper box: tan/beige precast, tint (0.86, 0.82, 0.72) (was near-white), deep vertical fins at 3 m bays
  (0.45 x 0.4 m) [sv_SEface, sv_Eface]. Narrow tall slit windows, groups of 3 on the SE face in some bays
  [sv_SEface]; groups of 4 on the SW face [vo flickr]; NE blank [vo drone]; E and NW stretches show none.
- Ground storey: dark brown solid recess under the cantilever with narrow slit windows (1.2 x 2.6 m bays at
  3 m), not curtain wall [sv_Eface, sv_SEface], brick-brown with tint (0.55, 0.5, 0.45). Columns in front of it
  keep the F01 recess [plan].
- Parapet coping: same cream as the walls (no separate white trim) [vo drone, sv_SEface: no white band seen].
- Roof: gravel [vo Esri]. Penthouse walls cream [ref1].
- SE retaining wall: fieldstone (sandstone material) 1 m high in front of the service door, position [inferred].
- Link: brick-tile base (brown) [sv_N]; wood slats on the SE side screen [sv_link_E].

## Known gaps / still [inferred]

SW main door look, NW face (sv_NW: no door visible, hidden by shrubs, dark brown wall base [seen]), exact column spacing,
NE face door positions beyond the link, door positions on the SE face (+-3-4 m), link face orientation, SE retaining wall
extent. No rooftop units, roof seams or penthouse door modelled.
