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

OSM entrance nodes (`osm_doors.py EDC`, from `data/osm_paths.json`; node ids not available, Overpass
blocked), model-frame positions [osm]:

| Node pos | Tags | Model |
|---|---|---|
| (-30.7, -6.6) | door=hinged, wheelchair=yes, level 0 | MAIN entrance, SW face, 2 leaves, in the recessed glazing 3.6 m behind the column line at u 16 (position [osm], look [inferred] from vo flickr "glazed entrance under the box": clear glass, silver frame, sidelights) |
| (10.5, 11.6) | door=double, wheelchair=limited, level 0 | link to the Education Tower, outer NE face of the link at u 50 (position [osm] moved 1.7 m onto the link face, look [inferred]) |
| (10.8, 22.3), (20.0, 16.8) | door=double | EDT yard doors, 8 and 14 m off the EDC footprint: not modelled, belong to EDT |

No eye-level photo of either door was available (no Street View capture made). Cameras
`ent_sw`, `ent_link`; before/after cmp `renders/cmp_ent_sw_before_after.jpg` (old model left).

## Known gaps

SE, NW faces and the exact column / pilaster spacing [inferred]. No rooftop units, roof seams or
penthouse door modelled. Penthouse is cream, not white (no lighter library material).
Slot-window groups only on the SW face [seen] vo flickr.
