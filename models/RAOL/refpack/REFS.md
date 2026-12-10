# RAOL reference pack

Rothney Astrophysical Observatory Lab, Priddis (the southern rectangle with the two roof domes),
with the structures beside it. Marks: **[seen]** photo or aerial, **[lidar]** NRCan HRDEM 1 m 2020
(`refs/view_only/lidar_heights.txt`, regenerate with `lidar_heights.py RAOL`), **[plan]**, **[osm]**,
**[inferred]**. Model frame: origin = vertex-mean centroid of OSM way/171846799 (ODbL). z = 0 = floor 1
at the north entrance, 2.8 m above the LiDAR datum (10th percentile ground, 1274.71 m asl).

## Plans

F01 outline/OSM IoU 0.839, B1 0.464 (partial basement). OSM is used, with the F01 entrance recess
(ring in build.py). The ground drops south and west (LiDAR ground over datum: N +2.6, E +2.8, S +1.4,
SW +0.9, W 0.0) and the basement has windows there. The model keeps one storey on flat ground.

## Massing

| Item | Value | Mark |
|---|---|---|
| Flat roof | 3.1 m above z 0 (DSM peak 5.9 over datum, 120 m2); parapet 0.45 (top 3.55) | [lidar] roof, parapet height [inferred] (old build: 4.2 / 0.6, "approx") |
| Walls | dark brown brick, dark fascia and parapet | [seen] |
| Large dome | radius 5.5 at (5.9, -1.3), drum to 4.7, top 10.1 (DSM 12.9) | [lidar] top, [seen] aerial + ref1 plan position; drum height [inferred] |
| Small dome | radius 1.95 at (-10.9, -5.2), top 6.5 (DSM 9.28 at point) | [lidar] top, [seen] aerial + ref1 position |
| Shutter rails | two rails over the closed slit of each dome (big: bearing 200, small: 290) | [seen] |
| Container 6.0 x 2.6 x 2.6 at (-20.6, -2.0) rot 20 deg; low enclosure 6.0 x 3.4 x 1.5 at (-27.2, -5.0) | positions from aerial | [seen]; heights [inferred] |
| Antenna mast (-6.4, 4.9) to 9.2, small drum 0.8 x 0.2 at 7.3-8.1 | | [seen]; heights [inferred] |
| 3.3 m radio dish at (19.2, -14.5), pole to 2.9, tilt 180/55 | | [seen] aerial; tilt [inferred] |

Old build heights (flat ground, no LiDAR): roof 4.2, dome tops 11.5 and 8.6; LiDAR replaces them.

## Facades

| Face | Content | Mark |
|---|---|---|
| North | red single door at x 4.7 (u 7.15-8.25, 2.4 high), five 0.8 m wide windows at x 3.0, 1.4, -0.2, -2.0, -3.8 | [seen] panorama + [plan] |
| North recess (x -8.9..-7.5, back wall y 4.3) | dark glass door 1.1 m wide in the back wall | [plan]; leaf and glass [inferred] |
| South | six white-framed windows 1.1 m wide at x -4.5, -2.6, -0.7, 1.2, 3.1, 7.0 | [seen] view-only, count approximate |
| West | tall grey panel double door (2.6 m, u 2.0-4.6 from the north), one window | door [seen]; window and leaves [inferred] |
| East | one door at y -2.8..-1.7 | [inferred] |

## Entrances

No OSM entrance nodes exist (`osm_doors.py RAOL` lists none; Overpass not queried). Every door is
`ak.entrance`. Cameras: `ent_north`, `ent_recess`, `ent_west`, `ent_east`. No eye-level photo exists,
so recess depth (0.1-0.12), leaf counts, opaque leaves and frames are [inferred]; no canopy or steps seen.

## Photos and sources

- refs/ref1_rao_w.jpg (CC BY-SA 4.0, Royalbroil): camera fitted to 9 points (rms 2.8 px) with the old
  farkit solver, stored as `REF1` in build.py. Shows both domes, dark walls, container; dome tops look
  ~1 m higher than LiDAR (old fit heights).
- View-only: UCalgary aerial (Justin Mansell), RAO page banner, history photos, Esri World Imagery z19
  (see `refs/SOURCES.md`); no copies saved.

Not modelled: concrete slab east of the lab, a flat white object south of it (not identified), the
small instrument housing outside the fence, the fence, the walk-out basement windows.
