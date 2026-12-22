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
| Roof | light grey ribbed sheet #ADB1B0, ribs down the slope (every 0.61 m in the model, half of the real number), ridge cap with three white straps, one round vent near the south-east; no ridge units | [seen aerial 2026-09] |

## Facades
- North face [seen sv 2024-06]: tan siding with ribs every 0.305 m, charcoal bay (u 9.87-18.7 from the NE corner) from the ground to
  the ridge, white overhead door (3.0 x 3.7 m) at its west end, white light near the ridge, dark lamp on the tan wall west of the
  bay, a tall dark panel (z 1.85-4.1 m) on the tan wall east of it, partly hidden by a post. The dark flashing follows the gable slope;
  there is no level band at eave height.
- East face: tan siding [seen in part]. South and west faces: the same siding [inferred]; trees hide them from the road (Street View
  Physical Plant Rd, May 2023).
- Left out: vehicles, bins, stored materials, containers, fences.
- Not geo-registered in the floor plans, so the placement is approximate.

## Entrances (OSM has no entrance node on GS; Overpass not queried; osm_doors.py lists none)
Doors 1-3 are [seen] in Street View (north face, view-only); leaf counts [inferred]:
1. Overhead door in the charcoal bay (main, `ent_north`): white, no canopy, no steps; panel joints [inferred].
2. Man door east of it (x 0.45-1.3 from the old plan centre), dark leaf; a parked truck hides it in 2024, so it rests on an older panorama.
3. Man door west of the bay (`ent_north_w`), dark leaf, head at 2.9 m. The yard is 0.5 m higher there [lidar], so the model has a step [inferred].
4. South door at x 0.5 (`ent_south`) [inferred] behind the grey landing and white steps in the aerial of Sep 2026 [seen].

## Street View Jun 2024 check (pano A9sjjczHvqE7KHnRdNqIoQ at 51.0773986,-114.1429975, McCaig St, fov15, view-only)
- `VIEWS["sv_ent"]` stands at the real pano (74.1, 124.8), eye 4.2 m over the floor; the photo's h215 reads as 213.65 on the wall corners.
  The render overlays the bay, doors and lamps within about 0.3 m.
- The roof looks blue-grey in this photo because it mirrors the sky; its colour is from the aerial of Sep 2026.
- Still [inferred]: south and west faces (not in any photo), door leaf counts, east man door detail.

## Gaps
No eye-level photo stored; door widths and heights are estimates (+-0.2 m). Old model heights were 4.3 / 5.5 m (panoramas only); lidar refined the eave to 4.4 m.
