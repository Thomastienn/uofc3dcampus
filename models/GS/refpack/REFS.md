# GS (General Services Building) reference notes

Single-storey metal service shed west of the athletic fields. Marks: [seen] imagery or panorama (view-only),
[lidar] NRCan HRDEM 1 m (2020), [sat] aerial, [plan] UCalgary floor outline, [inferred].

## Massing
| Item | Value | Source |
|---|---|---|
| Footprint | 30.7 x 45.5 m plan outline, centre (1.6, -4.9) in the OSM-centroid frame | [plan], agrees with the aerial roof [sat] |
| OSM way | way/271935037, 31.4 x 49.7 m, includes the south doorstep strip; IoU with plan 0.90; vertex mean sits 4.9 m north of plan centre (extra north node); aerial roof sits about 2 m west of it | OSM, ODbL |
| Eave | 4.4 m (lidar 4.3-4.5 m over its datum; panoramas 4.3 +-0.5 m) | [lidar] [seen] |
| Ridge | 5.5 m, runs north-south (lidar 5.4 m; panoramas 5.5 +-0.5 m) | [lidar] [seen] |
| Ground | within 0.5 m of datum on every side (N +0.1, S +0.4); z = 0 at the north doors | [lidar] |
| Roof | light standing-seam metal, two small ridge units (0.7 x 2.2 m, +0.35 m above ridge, near centre of the north half), one round vent (0.9 m, near the south-east) | [seen] [sat] |

## Facades
- North face: tan ribbed siding, charcoal bay (u 9.87-19.07 from the NE corner) with white overhead door
  (3.0 x 3.2 m), man door (0.85 x 2.15 m) and lamp; a second man door west of the bay; dark eave trim [seen].
- East face: tan siding [seen in part]. South and west faces: plain tan siding [inferred]; trees and
  construction block the view. Doors there are not modelled.
- Left out: vehicles, bins, stored materials, containers, fences.
- Not geo-registered in the floor plans, so the placement is approximate.

## Entrances (OSM has no entrance node on GS; Overpass not queried; osm_doors.py lists none)
Position and look of all three are [seen] in Street View (north face, view-only); leaf counts [inferred]:
1. Overhead door in the charcoal bay (main, `ent_north`): flat white panel, no canopy, no steps.
2. Man door east of it (x 0.45-1.3 from the old plan centre), dark leaf, lamp above.
3. Man door west of the bay (`ent_north_w`), dark leaf.

## Street View Jun 2024 check (pano A9sjjczHvqE7KHnRdNqIoQ, McCaig St, h215 fov15, view-only; cmp in renders/view_only/)
- [seen sv Jun 2024] tan ribbed siding, charcoal bay with white overhead door in its west half, man door west of the bay, gable roofline, long east face. Render from the estimated pano pose (~220 m NE) matches layout and proportions.
- Roof reads dark blue-grey at low angle in the photo but light in aerial [sat]: tint set to mid blue-grey (compromise).
- No windows on the visible north/east faces. East man door hidden by a truck: [seen] earlier panorama only.
- Still [inferred]: south and west faces (not in any photo), door leaf counts, east man door detail, pano position (no lat/lon read).

## Gaps
No eye-level photo stored; door widths and heights are estimates (+-0.2 m). Street panorama poses kept in
build.py `VIEWS["nw"]`. Old model heights were 4.3 / 5.5 m (panoramas only); lidar refined the eave to 4.4 m.
