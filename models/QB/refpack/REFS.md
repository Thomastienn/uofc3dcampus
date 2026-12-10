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
| Lean-to | 7.6 x 3 m at the south-east, roof 2.9-3.5, white door on its east face | [plan] + [seen] |
| East gable | two white overhead doors with four panes each, four vents under the ridge | [seen] |
| North face | row of 13 small high windows | [seen]; exact count approximate (trees) |
| West gable, south face | plain | [inferred] |
| Materials | khaki ribbed steel walls, off-white ribbed roof | [seen] |

Not modelled: the animal pens and sheds in the yard, the sign on the gable.

## Remodel (archkit build)

Footprint choice: the OSM way/307470165 ring (skewed, 1.8 m off the aerial) is not used for walls; the main barn is the aerial rectangle x -15.9..15.7, y -8.0..10.4 (OSM width, aerial depth) [seen]. Heights eave 4.5, ridge 6.8 scaled off the 18.4 m east gable [seen, approx]; no LiDAR run. Lean-to 7.6 x 3 m at x 7.0..14.6, y -11..-8, wall 2.9 (south) to 3.5 (north), roof falling away from the barn [plan, aerial, seen].

Entrances (no OSM entrance nodes: osm_doors.py QB lists none; Overpass not queried; ak.entrance for all):

| Entrance | Where | Look | Mark |
|---|---|---|---|
| East gable, door 1 | east face u 1.3..6.1 | white overhead door 4.8 x 3.9 m, 4 panes in the top row, 0.15 m recess | position [seen], look [seen] |
| East gable, door 2 | east face u 12.2..17.0 | same | [seen] |
| Lean-to side door | lean-to east face u 0.9..1.9 | white single door 2.25 m high | [seen] |

Other [seen]: four small vents under the east ridge (z 5.25..5.95); 13 high windows on the north face (z 2.9..3.8, 1.2 m wide, exact count approximate, trees). West gable, south face: plain [inferred]. Khaki ribbed steel walls (cf_ribbed_silver tinted), off-white ribbed roof (cf_metal_white) [seen]; shared-library materials stand in for the old trim sheet [inferred].
Cameras ent_east/ent_leanto: positions [inferred]. Not modelled: yard pens and sheds, gable sign, roof overhang at the gable ends. Sources: refs/SOURCES.md (view-only, nothing saved; UC Geospatial panos June 2026, Esri World Imagery z19).
