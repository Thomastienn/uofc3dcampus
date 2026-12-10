# RAOIC reference pack

Rothney Astrophysical Observatory Interpretive Centre, Priddis (the northern, wedge-shaped building),
with the structures beside it. Marks: **[seen]** photo or aerial, **[lidar]**, **[plan]**, **[osm]**, **[inferred]**.
Model frame: origin = vertex-mean centroid of OSM way/171846800 (ODbL). z = 0 = building floor = LiDAR datum + 1.0 m.
Rebuilt on archkit (`build.py`); the old modelkit script is in git history.

## Sources

- OSM way/171846800 footprint [osm]. No OSM entrance nodes: `osm_doors.py RAOIC` lists none (Overpass not queried).
- `refs/ref1_rao_w.jpg` (Royalbroil, CC BY-SA 4.0, 2016, from Highway 22 WNW) [seen]. Camera fitted in `build.py`
  (`REF1` points, rms 2.8 px). Its points set the original roof heights (6.8 / 4.4 m).
- View-only (not stored): UCalgary aerial by Justin Mansell, page banner RAO-IMG_3819, history-page photos, Esri World
  Imagery z19 [seen]. They gave the south end, domes, sheds, roll-off shed and plan positions.
- NRCan HRDEM 1 m LiDAR (2020) via `lidar_heights.py` [lidar]: datum 1274.55 m asl; ground +0.0 (NW) to +1.1 (S) m
  around the walls; DSM falls from 6.8 m (y = +10) to 5.0 m (y = -14), top 7.0 m, roof area 317 m2.

## Plans

F01 outline/OSM IoU 0.775: the plan wedge is about 0.7 m narrower on each side. OSM is used.

## Massing and facades

| Item | Value | Mark |
|---|---|---|
| Centre | OSM wedge, single-slope grey standing-seam roof (`cf_roof_grey`) | [seen] ref1 |
| Roof heights | 6.0 m at the north end, 4.0 m at the south. Old ref1 fit gave 6.8 / 4.4 m (z = 0 chosen lower then); LiDAR wins | [lidar] |
| Eave | grey metal fascia 0.32 m tall, 8 cm proud | [seen] ref1 |
| West face | horizontal grey steel (`cf_ribbed_silver`) with pale bands every 0.9 m, 0.32 m tall | [seen] ref1 |
| North face, notch jog | grey steel, no openings | [inferred] |
| South end | red-brown wood (`cf_cedar` tinted 0.62, 0.36, 0.25), white door, window 7.0-8.6 x 1.1-2.3 m | [seen] view-only; sizes approximate |
| East face (10.9 m edge) | wood cladding, two windows (1.5-2.9, 4.0-5.4 m x 1.0-2.4), glazed double door | [inferred] |
| Other east faces | wood, blank | [inferred] |
| Telescope dome east of the centre | drum radius 2.65 and 3.1 m tall, rim ring radius 2.78, white hemisphere radius 2.7, open shutter slit facing north | [seen] panorama + aerial; heights approximate |
| Its two sheds | grey and white boxes, 2.8 and 2.6 m, door on the smaller one's north wall | [seen]; door [inferred] |
| Roll-off roof shed | 4 x 3.2 m white gable shed, walls 2.5 m, ridge 3.3 m, door on the west end, south of the centre | [seen] aerial, panorama, ref1; door [inferred] |

## Entrances

| Entrance | OSM node | Look | Mark |
|---|---|---|---|
| East double door, 2.2 m opening, 0.3 m recess, 0.95 m leaves, transom, 1.2 m silver canopy | none | placed on the south part of the east face | [inferred] |
| South white service door, 1.2 m opening, one leaf | none | white door beside a window at the south end | [seen] view-only |

No eye-level photo of either door was found (no OSM nodes, no Street View checked), so door sizes are guesses.

## Not modelled

Concrete pads, paths, fence, weather mast, trees, the two lab domes and other outbuildings north/east (see view-only banner).
