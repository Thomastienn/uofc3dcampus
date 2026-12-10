# YA (Yamnuska Hall) reference notes

Second-year residence on 24 Avenue, completed 2011. No floor plans, no committable photos. Marks:
[seen] in a photo or aerial, [osm] OpenStreetMap, [lidar] NRCan HRDEM 1 m DSM (2020), [inferred] deduced.
The old modelkit build (repo history, before the archkit remodel) is the source of the [seen] items.

## Sources
- Footprint: OSM way/165680964 (name Yamnuska Hall, levels 7, height 18 m), ODbL. The H plan minus the low
  north wing is `MAIN` in build.py, the wing is `WING` (its OSM outline).
- LiDAR: `python3 -I models/_tools/lidar_heights.py YA --cell 8 --at=...` (view-only output in
  refs/view_only/). Datum = 10th percentile of ground outside walls = south ground = z 0.
- View-only photos (never stored): UCalgary residence page hero photo (courtyard facade, window units, curtain
  walls); UCalgary news "yamnuska-hall-receives-leed-certification" photo (entrance canopy, columns, red entry,
  tan bar end); Esri World Imagery z20 (roof pavers, plant, wing, courtyards). No new views in the remodel.

## Massing (z = 0 = south ground floor)
| Item | Value | Source |
|---|---|---|
| Storeys | 7 (ground floor 3.9 m + 6 x 2.867 m) | [osm levels=7], [seen]; ground-floor height [inferred] |
| Roof level | 21.1 m (1947 m2 peak) | [lidar]; old build 21.0 + 0.7 parapet from photos |
| Parapet | 0.6 m | [inferred] |
| North wing | 7.1 m (234 m2) | [lidar]; old build 7.5 m from aerial shadow |
| Roof plant | 23.5 m (92 m2) = 2.4 m blocks | [lidar]; plant outlines and the 1.8/1.6 m lower blocks [seen aerial] |
| Ground | S +0.0, E +0.1, W +0.3, NW +1.0, N +1.7 (grade at N entrance +1.4, at wing end +1.9) | [lidar] |
| OSM height tag | 18 m, disagrees with LiDAR/photos | [osm] |
- H plan: two east-west bars and a north-south link, one low wing to the north [osm, seen aerial].

## Faces
| Face | Content |
|---|---|
| North bar south (west court), other panel faces | pale blue-grey metal panels, staggered tall window units (single 1.37 m or paired 2.9 m, rows 1-6) with dark panel below, narrow vent over a red square; dark glazed ground floor under a dark band [seen hero photo]; unit positions and the 45 % pairing random [inferred] |
| North bar north | same panels, flat canopy on round columns and red entry box east of the wing [seen news photo]; canopy size and position [inferred] |
| Link west, south bar north | banded blue-grey curtain wall, glazed ground floor with columns [seen; south bar face only obliquely] |
| Link east | as the west face [inferred] |
| Bar ends | tan cladding, one dark glazed strip, narrow side windows [seen on one end; others inferred] |
| North wing | glass band over a concrete base, panel fascia [inferred] |
| Roof | flat, brown walkway pavers round each bar, plant at both junctions [seen aerial]; plant heights [inferred] except 2.4 m [lidar] |

## Entrances (OSM node ids not retrieved: Overpass blocked; positions from osm_doors.py)
| Door | Position | Model |
|---|---|---|
| S main | OSM entrance=main, covered=yes, wheelchair=yes, level 0, node at (-3.6, -31.9), 3.2 m inside the S face [osm] | 4 leaves, recessed 3 m under the building, opener post [inferred] |
| N canopy | x 4.5..10, y 23.75, no OSM node [seen news photo] | red entry box 0.6 m deep, 4 dark glazed leaves, canopy x 0.9..17 out 6.75 m on 2 columns [seen]; widths, leaves, grade 1.4 m [inferred] |
| Wing N | OSM entrance=main, level 1, access=private, (-5.9, 48.0) [osm] | 2 leaves, 0.4 m recess [inferred] |
| E end | OSM entrance=yes, level 0, access=private, (32.2, 15.2) [osm] | 2 leaves in the end glazing strip [inferred] |

OSM node (76.7, -26.4), entrance=yes, lies 30 m outside the footprint: not modelled.

## Known gaps
- No eye-level or committable photo of any door except the N canopy (view-only, not re-read).
- Ground floor faces are dark glass with mullions every 3 m [inferred].
- Terrain is not modelled: the N entrance floor sits at z 1.4 over the flat render ground.
