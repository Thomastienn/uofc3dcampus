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

No committable photo found (Commons had none, rechecked 2026-12-10; Flickr/Openverse only CC BY-NC-ND). View-only (plus 8 Street View shots, SHOTS.md):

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

## Remodel notes (archkit build)

Heights re-measured from NRCan HRDEM 1 m LiDAR (2020), datum +0.15 m = floor; z = DSM - 0.15.
Ground by side is within +0.0..0.2 m of the datum everywhere; at the pavilion the ground falls
to -0.2 m at x 78 (steps to the lower grade). Old build values (6.0 low roofs, 9.5/11.0 spine, 7.6
lobby, 9.0/12.4 pavilion/drum, all [inferred]) are superseded by the [lidar] ones below.
LiDAR roof levels: 1.5, 3.5, 5.3 (1312 m2), 7.7 (1910 m2), 11.1 m (321 m2); top 13.2 m (99th pct 11.4).

| Item | Value | Mark |
|---|---|---|
| NE/NW low blocks, flat, parapet 0.4 | roof top 5.1 | [lidar 5.3] |
| west teeth x -44..-7 | 5 shed roofs, period 22 m (1.5 m slots at y -35, -13, 9, 30.6, ~53), each rising north 5.1 -> 8.2 | [lidar], slots [plan] OSM |
| tall strip x -7.2..1.5, y -43.7..45.5 | roof 10.95, E/W glass band 8.2-10.2 | [lidar 11.0], glazing [inferred vo4] |
| spine gable x 1.5..27.5, y -37.3..60.7 | eave 7.0, ridge 8.5 at x 14.5, N-S | [lidar 7.2 / 8.7] |
| SE block (y < -4) | shed roof rising east 6.2 (x 30) -> 7.8 (x 66) | [lidar] |
| lobby strip x 33..61.5, y 27..38.7 | shed roof 5.9 -> 8.3 rising east | [lidar], extent [seen aerial shadow] |
| pavilion x 61.5..72.2, y 29.5..38.7 | roof 8.6, canopy slab 8.7-9.1 out 4 m E (to x ~76) | [lidar 8.85 / 9.2-9.6], [seen vo3] |
| cistern drum r 1.7, top 10.3 | straddles the canopy, base 1.2 m under it | [seen vo1-vo3], top [lidar 10.5 at (71,31)], centre [inferred] |
| NW addition x -42.5..-9, y 52.6..73.8, roof 5.1; RTU 6x5 m to 8.1 at (-29.6, 64.4) | | [lidar 5.5 / 8.1], extent [seen aerial] |
| 3 more rooftop units (-25,20) (-25,-25) (48,-25) | 1.9 m | [inferred] (old build) |

## Entrances

OSM has no entrance node on this building (osm_doors.py CSB lists none; Overpass blocked, no ids).
Street View (view-only, Jun 2026 capture, refs/view_only/SHOTS.md, not committed) checked 2026-12-10:
- Main: E face of the glass pavilion. [seen sv Jun 2026]: 2 door groups, 4 glass leaves in grey frames, transom light,
  level paved apron (no steps, rails or opener), flat canopy on thin grey steel posts, white freestanding sign slab right
  of the doors, 2-storey grey-mullion curtain wall with horizontal transoms. Leaf width 0.95, recess 0.3, sign size, post
  positions [inferred]. Cameras `ent_E`, view-only `sv_main_zoom`, `sv_main_E`.
- Side door B, N wall of the NE block (46, 51.6): [seen sv Jun 2026] single glazed leaf in a flush bay, no canopy, no steps;
  exact u along the wall [inferred]. Camera `ent_N`.
- NW wing N face (-24, 73.8): [seen sv Jun 2026] single flush door right of centre; leaf look [inferred]. Camera `ent_NW`.
- Side door A, E wall of the SE block (66.6, -24): door NOT seen (hidden by trees) [inferred], 2 leaves, no canopy. Camera `ent_Es`.
- S face: no door [seen sv Jun 2026]. W face and pavilion N/S sides: no photo, nothing modelled [inferred].

## Massing (old build, kept for the record)

| Item | Value | Mark |
|---|---|---|
| low blocks (all of the OSM ring + NW addition) | roof 6.0 m, parapet to 6.6 m | height [inferred] from vo1 (car scale) |
| spine x -3.5..27.5, y -37.2..60.5 | eaves 9.5, ridge 11.0, standing-seam gable, ridge N-S | extent [seen aerial], heights [inferred] |
| lobby strip x 33..61, y 27..37.5 | roof 7.6 | [seen aerial shadow], height [inferred] |
| entrance pavilion x 61.2..72.2, y 29.5..38.8 (OSM bump) | glass to 9.0, canopy 9.0-9.6 projecting 6 m E, drum to 12.4 | [seen vo1-vo3], sizes [inferred] |
| rooftop units | one on the NW addition [seen aerial]; three others [inferred] | |

## Faces (Street View Jun 2026 [seen sv Jun 2026] where marked)

- Wing cladding: horizontal ribbed corrugated silver/white metal [seen sv Jun 2026] (model uses cf_ribbed_silver; its
  rib texture is vertical, the only ribbed tile, so the rib direction is wrong); glazing blue-tinted ribbon, grey frames.
- E wall at side door A: dark perforated mesh, 3 ribbon bands, ground storey green-tinted [seen sv Jun 2026]; model: dark
  ribbed stand-in, 3 bands, blue glass (frosted white/green panes need extra materials; over the 8-material budget).
- S face of the S wing: tall glazed bays ~2.5 m, ribbed spandrel, no door [seen sv Jun 2026].
- NW wing N face: ribbed cladding, window groups, one door [seen sv Jun 2026].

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
