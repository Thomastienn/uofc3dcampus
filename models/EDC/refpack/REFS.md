# EDC reference pack

Education Classroom Block ("Education Block" in OSM), University of Calgary, building 11.
Built in the late 1960s with the Education Tower (EDT, building 19), which stands NE of it.
Werklund School of Education. Architect and exact year not found.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen. View-only photos are marked (vo).

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973050
(51.076837, -114.1265308). z = 0 is the ground floor (01).

## Photos

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/ref1_aerial_qyd.jpg | CC BY 2.5 | SW + SE faces and roof; oblique winter aerial from the SSW | Plain cream upper box, dark recessed ground floor on the SE face, flat roof, one white penthouse near the SE end, Education Tower behind |
| ../refs/view_only/vo_esri_aerial.jpg (vo) | Esri, view only | Roof, top-down | Gravel roof with seam lines, white parapet coping, penthouse 15.5 x 7.7 m, low link roof to EDT on the NE face near the N corner |
| ../refs/view_only/vo_flickr_97067591.jpg (vo) | All rights reserved | Probably the SW face, from the SW parking, sunset | Blank cream precast upper storeys, groups of tall slot windows, columns along a recessed ground floor |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| SW (long) | 1 (ref1, far) | 1 (flickr, identity probable, not certain) |
| SE (short) | 1 (ref1, far) | 0 |
| NE (long) | 0 | 0 (roof of link only) |
| NW (short) | 0 | 0 |
| Roof | 1 (ref1) | 1 (Esri) |

Searched: Commons (Category:University of Calgary and Buildings of the University of
Calgary, full-text "Education Calgary", "Werklund", "Education Tower", Daderot set: none of
EDC), Flickr web search (several queries; only tower photos plus the one above), UCalgary
facilities page (hero shows only the Education Tower), Taylor Institute and UCalgary history
and news pages, web search. Openverse skipped (bot check).

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py EDC`. Source `data/EDC.json` (UCalgary wayfinding).

| Level | Area m2 | IoU outline/OSM | Use |
|---|---|---|---|
| B1 | 2993 | 0.959 | basement, not modelled (extends N under the plaza, tunnel) |
| 01 | 2439 | 0.819 (footprint 0.979) | ground floor recessed 3-4 m on SW, SE, NE; walls of the ground storey [plan] |
| 02 | 2980 | 0.979 | full rectangle 70.8 x 42.3 m, axis 29.5 deg; upper box [plan] |
| 03 | 2980 | 0.979 | same as 02 [plan] |
| 04 | 127 | 0.043 | penthouse outline. **Misplaced**: centroid (-2.5, -12.7) but the Esri roof and ref1 put the box at (8.0, -29.8), ~15 m from the SE end and centred across the width. Shape and angle match the satellite (15.5 x 7.7 m), so build.py moves it by (+10.5, -17.1) m |

## Massing

- Ground floor 01, z 0-4.5: dark glazing on the F01 outline [plan]; colour [seen] ref1 SE
  face (dark band); height 4.5 m [inferred].
- Columns 0.6 m every ~7 m along the outer line where 01 is recessed [seen] vo flickr on SW;
  spacing [inferred]; on SE and NE [inferred].
- Upper box 02-03, z 4.5-12.5, F02 rectangle [plan], cream precast [seen] ref1. Storey
  count 3 above grade from the plans; storey heights 4.0 m [inferred], not measured.
- Slot windows: groups of 4 tall slots per storey every 12 m [seen] vo flickr (SW face,
  approximate count). Same pattern on SE, NE, NW faces [inferred].
- Parapet 0.6 m with white coping [seen] Esri; gravel roof [seen] Esri.
- Penthouse z 12.5-16.5, F04 outline moved (see above) [seen] ref1 + Esri; height [inferred]
  from its shadow; light metal panel walls [inferred], white in ref1.
- Link to Education Tower: one storey (0-4.2), dark glazing, only the 4 m half nearest EDC,
  between (7.8, 6.5) and (3.6, 18.9) on the NE face [plan] F01 notch + Esri roof; height
  [inferred].
- NE and NW faces: not photographed; built like SW [inferred].

## Cameras

ref1: fitted from 6 points (3 roof corners, 2 soffit corners, penthouse top centre),
rms 6.6 px. The view is near-affine, so lens/distance come from the guess.
