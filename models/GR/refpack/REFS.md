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

- West: block piers about every 5 m, beam ends and clerestory on the southern two thirds, two
  white overhead doors at the north end, pierced-block screen wall south of the corner [seen].
- South, west wing: one overhead door, clerestory west of it [seen]. East of the door is behind
  trees and left plain.
- South, front wing: clerestory, narrow tall windows, wall air conditioners, glazed entrance
  vestibule with its own flat roof [seen]. West part partly behind trees: its clerestory is
  [inferred] continuous and no windows are added there.
- East end: lighter wall, three tall windows [seen]; north of y = -4 hidden, left plain.
- Courtyard faces (east side of the west wing, north side of the front wing) and the north-east
  block: no panorama sees them. Plain walls and roof edge only [inferred].
- Roof: flat, grey; north-east block lower and darker [seen from above]. Small roof units
  [seen from above, lidar].

## Left out

Vehicles, bins and yard equipment; the free-standing wooden shed and green utility box west of
the building (separate objects); the wood fence; the entrance sign; pipes and meters; trees.

## Archkit remodel (build.py)

Materials (library, tinted): `cf_precast_cream` block (212,205,188; east end 226,223,212; piers
196,190,174 [seen]), `cf_mullion_bronze` fascia, beam ends, frames, sills (brown 90,71,63 in the
old build [seen]; library bronze is a little darker), `cf_glass_dark`, `cf_metal_white` doors and
air conditioners, `cf_roof_grey` (north-east block darker), `cf_rooftop_mech`. The old build used
one neutral tile with these tints.

Massing: walls z -0.05..3.25 (north-east block 2.7), fascia slab 3.25-3.85 (block 2.7-3.2)
[lidar]. Fascia is a solid brown slab, 0.6 m deep [seen].

### Entrance (the only public one)

- OSM: no entrance node on way/271935828 (`osm_doors.py GR` lists none; node ids not looked up,
  Overpass blocked). Position [seen] from panoramas TCMO4oKOAY-wEV7HA9jP7w and
  J4G3AGlPI7XYvEzFMJ12lw (2021-04): glazed vestibule on the south face of the front wing,
  x 10.2-13.3, y -15.7 to -13.1.
- Look [seen]: glazed box 3.1 x 2.6 m with brown frames (posts at x 10.27, 11.15, 12.15, 13.23),
  double door, transom bar at 2.15-2.25 m, own flat roof (x 9.5-14.3, 2.75-3.2 m).
  [inferred]: recess 0.2 m, leaf 0.9 m, no steps or canopy columns, side-glass mullion every
  0.87 m on the east and west faces. Door opener post, rails, ramp: not seen.
- Camera `ent_south`: `renders/ent_south.jpg`; before/after `renders/cmp_ent_south_before_after.jpg`
  (left old model, right new).

### Overhead doors [seen]

West face: two at y 29.2-32.4 and 23.7-27.5 (3.0 m high); south face of the west wing: one at
x -25.8 to -22.4 (2.8 m). Four small lights each at 1.75-2.0 m. [inferred] recess 0.15 m.

### Photo pass (Street View screenshots, view-only; SHOTS.md in the main checkout)

- [seen sv 2021-04] Single flush brown steel door, front-wing south face, x 1.4-2.6 (about 10 m west of the
  vestibule): no glazing, transom, canopy or steps; wall air conditioner above it. Added.
- [seen sv 2026-07] Brown single door east of the west-wing overhead door (u 8.0-9.2 from x -29.5). Added.
- [seen sv 2026-07] Two white overhead doors, west face north end: modelled (model has 4 lights per door,
  photo shows 3: count [inferred] kept).
- [seen sv 2021-04] Pierced-block screen wall, south-face clerestory, block piers, fascia, east end: match.
- [seen sv 2021-04] Vestibule frames brown, glazed sides, flat overhanging roof; two thin square posts at the
  front corners added (partly hidden by trees).
- Walls render a little yellower than the grey-cream photo under the render sun; tint left.
- Still [inferred]: vestibule leaf count (2) and width, transom bar height, recess, side mullion spacing,
  4-vs-3 lights, handles; north end, courtyard faces, north-east block (no pano).
- Checks: renders/view_only/cmp_sv_entS_zoom.jpg, cmp_sv_S_door_mid.jpg (not committed).
