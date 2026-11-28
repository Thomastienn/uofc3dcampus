# CSB reference pack

Clinical Skills Building, Faculty of Veterinary Medicine, University of Calgary, Spy Hill
campus (11877 85 St NW). Original building GEC Architecture, completed August 2009; 1 485 m2
addition by Stantec, March 2018 (both built by Stuart Olson). LEED Gold. The Veterinary
Learning Commons (DIALOG, 2025) south of it is a separate building and is not modelled.

Marks: **[seen]** = visible in a listed photo (all view-only, see `../refs/SOURCES.md`).
**[plan]** = read from `plans/01.png` / `plans/outlines.json`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/307470161
(51.1599904, -114.2170291), z 0 = ground floor.

## Photos

No committable photo found (Commons had none; Flickr/Openverse only CC BY-NC-ND). View-only:

| File | Face / viewpoint | Features |
|---|---|---|
| vo1_east_campus.jpg | E face from the NE across the field, ~150 m | long low white wings with ribbon windows, glass entrance pavilion with canopy and drum, spine gable roof behind, spine N gable end at the right |
| vo2_entrance_night.jpg, vo3_entrance_day.jpg | entrance pavilion close-up | 2-storey-high glass box, flat canopy on round posts, cistern drum, white horizontal metal siding |
| vo4_spine_interior.jpg | inside the N-S spine "street" | tall double-height street, steel frame, high side glazing |
| vo5_esri_aerial_z18.jpg | roof plan | spine gable (ridge N-S, x ~14), comb of west teeth with flat roofs, NE/SE blocks, lobby strip, drum at the E edge, NW addition |

## Footprint and levels

- Footprint: OSM way/307470161 [plan]. Plan F01 footprint/OSM IoU 0.953, outline/OSM IoU
  0.882 (raw outline is the inner wall line); OSM used.
- One plan level only (F01). Building is one tall storey everywhere [seen vo1]; the spine is a
  double-height street [seen vo4].
- NW addition x -42.5..-9, y 52.6..73.8 [seen aerial]: a flat-roofed block with an RTU north
  of the west teeth. It is not in the OSM way nor in the 2020 plan; probably post-2018 work.

## Massing

| Item | Value | Mark |
|---|---|---|
| low blocks (all of the OSM ring + NW addition) | roof 6.0 m, parapet to 6.6 m | height [inferred] from vo1 (car scale) |
| spine x -3.5..27.5, y -37.2..60.5 | eaves 9.5, ridge 11.0, standing-seam gable, ridge N-S | extent [seen aerial], heights [inferred] |
| lobby strip x 33..61, y 27..37.5 | roof 7.6 | [seen aerial shadow], height [inferred] |
| entrance pavilion x 61.2..72.2, y 29.5..38.8 (OSM bump) | glass to 9.0, canopy 9.0-9.6 projecting 6 m E, drum to 12.4 | [seen vo1-vo3], sizes [inferred] |
| rooftop units | one on the NW addition [seen aerial]; three others [inferred] | |

## Faces

- **E** (NE/SE blocks, entrance): ribbon windows z 1-2.5 with white panels above [seen vo1];
  curtain_clear pavilion [seen].
- **N**: NE block north wall and spine N gable end [seen vo1, oblique]; NW addition walls [inferred].
- **S**: SE block and spine south end [inferred], same as E treatment.
- **W** (animal-housing teeth): plain white panels, no windows [inferred].
- Spine side walls above the low roofs: white panel plus a glass clerestory strip 7.9-9.5 m
  [inferred from vo4 interior].

## Trim tiles

panel_white for the white horizontal metal siding (no white horizontal-siding tile exists;
metal_panel_h is mid-grey); ribbon_window for the ribbon windows; metal_seam for the spine roof;
ribbed_metal for the drum.
