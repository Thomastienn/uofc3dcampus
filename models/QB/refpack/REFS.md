# QB reference pack

Quarantine Barn, Spy Hill. Marks: **[seen]** view-only photo or aerial, **[plan]**, **[osm]**, **[inferred]**.
Model frame: origin = vertex-mean centroid of OSM way/307470165. z = 0 is the floor.

## Plans

F01 footprint/OSM IoU 0.853. The aerial puts the main roof at y -8.0..10.4 and the lean-to south of
it, inside the OSM rectangle. The placed plan sits about 1.8 m north of that, so in ?dev its north
wall shows just outside the model.

| Item | Value | Mark |
|---|---|---|
| Main barn | 31.6 x 18.4 m, gable ridge east-west, eave 4.5, ridge 6.8 | [osm] + [seen]; heights approximate |
| Lean-to | 7.6 x 3 m at the south-east, roof 2.9-3.5, white door (window in upper leaf) and white wall box on its east face, 2-pane window on the south wall | [plan] + [seen sv 2026-06]; window u position [inferred] |
| East gable | two white sectional overhead doors (4 seams, 4 panes each), dark brown jamb and corner posts, dark wall lights above, four white louvre vents under the ridge | [seen sv 2026-06] |
| North face | row of 13 small high windows | [seen]; exact count approximate (trees) |
| West gable, south face | plain | [inferred] (no photo) |
| Materials | khaki ribbed steel walls, off-white ribbed roof | [seen] |

Not modelled: the animal pens and sheds in the yard, the sign on the gable.

## Remodel (archkit build)

Footprint choice: the OSM way/307470165 ring (skewed, 1.8 m off the aerial) is not used for walls; the main barn is the aerial rectangle x -15.9..15.7, y -8.0..10.4 (OSM width, aerial depth) [seen]. Heights eave 4.5, ridge 6.8 scaled off the 18.4 m east gable [seen, approx]; no LiDAR run. Lean-to 7.6 x 3 m at x 7.0..14.6, y -11..-8, wall 2.9 (south) to 3.5 (north), roof falling away from the barn [plan, aerial, seen].

Entrances (no OSM entrance nodes: osm_doors.py QB lists none; Overpass not queried; ak.entrance for all):

| Entrance | Where | Look | Mark |
|---|---|---|---|
| East gable, door 1 | east face u 1.3..6.1 | white sectional door 4.8 x 3.9 m, 4 seams, 4 small panes (z 3.2-3.5), brown jamb posts 0.18 m, brown wall light above, 0.15 m recess, no canopy/steps/transom | [seen sv 2026-06] |
| East gable, door 2 | east face u 12.2..17.0 | same (light at u+2.4) | [seen sv 2026-06] |
| Lean-to side door | lean-to east face u 0.9..1.9 | white single door 2.25 m high, white frame, small window in upper leaf, flush, no canopy; white wall box north of it | [seen sv 2026-06] |

Other [seen sv 2026-06]: four small white vents under the east ridge (z 5.25..5.95); brown gable corner posts; 13 high windows on the north face (z 2.9..3.8, 1.2 m wide, exact count approximate, trees). West gable, south face: plain [inferred]. Khaki ribbed steel walls (cf_ribbed_silver tinted), off-white ribbed roof (cf_metal_white) [seen]; shared-library materials stand in for the old trim sheet [inferred].
Cameras ent_east/ent_leanto: positions [inferred]. Not modelled: yard pens and sheds, gable sign, roof overhang at the gable ends. Sources: refs/SOURCES.md (view-only, nothing saved; UC Geospatial panos June 2026, Esri World Imagery z19).

Wall/roof colours (khaki ribbed steel, off-white roof), north window row (13, white frames) checked against sv_east/sv_north: match [seen sv 2026-06]. Still [inferred]: west gable, south face, heights, lean-to window position, light/box positions (no photo of those spots). Review: renders/cmp_ent_east_before_after.jpg (left after, right before); view-only cmps in renders/view_only/ (render | Street View, not committed).
