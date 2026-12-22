# GR (Grounds Building) reference pack

OSM way/271935828. Single storey: cream concrete-block walls, flat roof with a deep dark brown
edge on beam ends, dark clerestory glazing under it.

Tags: [seen] in a photo, [plan] floor plan, [osm], [lidar], [inferred].

## Panoramas (view only, Google Street View)

| Pano id | Date | Looks at |
|---|---|---|
| MxLTD-uLHj0pyi7viC2hXA | 2026-07 | west face, south half |
| A4rAqlwdE0ol2vr6crj5lg | 2026-07 | west face, from the north-west |
| PbOf-zCzzxvkH-eggldUZQ, vEgpDdeWPF99hsJTBDOltg | 2026-07, 2023-05 | west face north end, two overhead doors |
| Vssbtnl3g0Ti31DjZqOM2A | 2021-04 | west wing south face |
| TCMO4oKOAY-wEV7HA9jP7w, J4G3AGlPI7XYvEzFMJ12lw | 2021-04 | front wing south face, entrance |
| XED0fZVT_PXYEvK3lQrOIw, 5VbKV8VYLoLHX31_zixW-A | 2021-04 | south-east corner and east end |

## Size

- Walls [plan]; roof outline [osm], which overhangs the walls by about 0.7-1.1 m [seen at the
  south-west corner].
- Roof top 3.85 m, north-east block 3.2 m [lidar]. Fascia depth 0.6 m, clerestory 2.6-3.2 m
  [seen, measured from panoramas, about 0.3 m accuracy].
- Positions along the walls come from panorama rays: expect about 1 m accuracy.

## Faces

- Walls, all faces: painted concrete block, stacked joints about 0.4 x 0.2 m, warm off-white, sun 239,234,220
  [seen sv_W_face 2026-07, sv_entS_zoom 2021-04].
- West: beam ends about every 5 m with a thin brown strip down the wall below each, clerestory of three panes per bay, two
  white overhead doors at the north end with three dark lights each and a brown trim, vent box, downpipe, pierced-block screen wall south of the
  corner [seen 2026-07].
- South, west wing: one overhead door, clerestory west of it, brown door east of it [seen 2026-07]. The rest is behind
  trees and left plain.
- South, front wing [seen 2021-04]: beams at x -13.1 + 4.95 n, clerestory, light brown door at x 0.4, slot windows at x 3.1, 4.0,
  4.8, 8.1, 9.0, 16.0, four wall air conditioners, low block wall round a bed from x 15 past the corner (its closed ends
  [inferred], its distance from the wall +/- 0.5 m). West part partly behind trees: its clerestory is [inferred] continuous.
- Vestibule [seen 2021-04]: one door between fixed panes with a transom, west side of pierced block, east side of block with two
  slot windows, flat canopy 2.45-2.72 m on thin posts.
- East end: three tall windows [seen]; north of y = -4 hidden, left plain.
- Roof: cool pale grey 170,182,174 with round ponding stains, brown joint between the wings [seen sat 2024-08-29].
- Courtyard faces (east side of the west wing, north side of the front wing) and the north-east
  block: no panorama sees them. Plain walls and roof edge only [inferred].
- Roof: flat, grey; north-east block lower and darker [seen from above]. Small roof units
  [seen from above, lidar].

## Left out

Vehicles, bins and yard equipment; the free-standing wooden shed and green utility box west of
the building (separate objects); the wood fence; the entrance sign; pipes and meters; trees.

## Archkit remodel (build.py)

Materials (library, tinted): `cf_trim_white` for everything painted (block, joints, brown fascia, beams, strips and canopy, light
brown door, white overhead doors), `cf_mullion_bronze` window and vestibule frames, `cf_glass_dark`, `cf_roof_white` tinted cool grey, `cf_rooftop_mech`.

Massing: walls z -0.05..3.25 (north-east block 2.7), fascia slab 3.25-3.85 (block 2.7-3.2)
[lidar]. Fascia is a solid brown slab, 0.6 m deep [seen].

### Entrance (the only public one)

- OSM: no entrance node on way/271935828 (`osm_doors.py GR` lists none; node ids not looked up,
  Overpass blocked). Position [seen] from panoramas TCMO4oKOAY-wEV7HA9jP7w and
  J4G3AGlPI7XYvEzFMJ12lw (2021-04): glazed vestibule on the south face of the front wing,
  x 10.2-13.3, y -15.7 to -13.1.
- Look [seen]: box 3.1 x 2.6 m; front with one door (head 2.09 m) between fixed panes, brown frames, transom to 2.45 m, canopy
  x 9.6-14.2, 2.45-2.72 m; west side pierced block, east side block with two slot windows.
  [inferred]: recess 0.12 m, handle. Door opener post, rails, ramp: not seen.
- Camera `ent_south`: `renders/ent_south.jpg`; before/after `renders/cmp_ent_south_before_after.jpg`
  (left old model, right new).

### Overhead doors [seen]

West face: two at y 29.25-32.4 and 24.3-27.5 (3.0 m high); south face of the west wing: one at x -25.8 to -22.4 (2.65 m).
Three dark lights each at 1.39-1.64 m [seen sv_W_north 2026-07]. [inferred] recess 0.15 m.

### Not seen by any panorama

North end, courtyard faces, north-east block: plain block wall [inferred].

## Remodel 2026-12-21

Block joints and paint colour, beams and strips, clerestory panes, overhead doors, vestibule, low wall and roof stains redone from the
photos above. Moved after measuring the 2021-04 panoramas again (camera 0.9 m over the building's ground, which lies higher than the
road): the front wing door from x 2.0 to 0.4 and its beams by 1.8 m; removed one wide window at x -0.8 that no photo shows.
