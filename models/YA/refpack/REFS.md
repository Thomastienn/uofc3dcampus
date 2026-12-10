# YA (Yamnuska Hall) reference notes

Second-year residence on 24 Avenue, completed 2011. No floor plans, no committable photos. Marks: [seen sv <date>] Google Street View (view-only; shots in refs/view_only/SHOTS.md, main checkout),
[seen] in a photo or aerial, [osm] OpenStreetMap, [lidar] NRCan HRDEM 1 m DSM (2020), [inferred] deduced.
The old modelkit build (repo history, before the archkit remodel) is the source of the [seen] items.

## Sources
- Footprint: OSM way/165680964 (name Yamnuska Hall, levels 7, height 18 m), ODbL. The H plan minus the low
  north wing is `MAIN` in build.py, the wing is `WING` (its OSM outline).
- LiDAR: `python3 -I models/_tools/lidar_heights.py YA --cell 8 --at=...` (view-only output in
  refs/view_only/). Datum = 10th percentile of ground outside walls = south ground = z 0.
- Street View, Jul/Aug 2026 (view-only, never stored): S main, wing N end, E end, W end (refs/view_only/SHOTS.md). Commons: 0 results.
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
| North bar south (west court), other panel faces | light grey-white flat panels in a grid, window groups of 1-2 units (2-3 panes) with dark frames, small red squares under some windows, thin parapet [seen sv 2026-07/08, S, W and E long faces]; per-unit positions and the 65 % pairing random [inferred]; dark glazed ground floor [inferred except S] |
| South bar south | colonnade: slim square piers every ~5 m (0.45 m), dark glazed shopfront set back 2.5 m under a flat soffit, retail tenants [seen sv 2026-07; setback depth inferred] |
| North bar north | same panels, no door [no photo of this face; the old red box here was the wing entry, see below] |
| Link west, south bar north | banded blue-grey curtain wall, glazed ground floor with columns [seen; south bar face only obliquely] |
| Link east | as the west face [inferred] |
| Bar ends | pale cream/buff cladding, one 3 m dark-framed glazed stair strip with a transom row per storey, narrow side windows [seen sv 2026-08, E end and W end; other ends inferred]; grey solid single door at the foot of E and W ends [seen sv] |
| North wing | glass band over a concrete base, panel fascia [inferred]; N end: canopied red entry (below) [seen sv 2026-08] |
| Roof | flat, brown walkway pavers round each bar, plant at both junctions [seen aerial]; plant heights [inferred] except 2.4 m [lidar] |

## Entrances (OSM node ids not retrieved: Overpass blocked; positions from osm_doors.py)
| Door | Position | Model |
|---|---|---|
| S main | OSM entrance=main, covered=yes, wheelchair=yes, level 0, node at (-3.6, -31.9) [osm] | 2 leaves (1 pair), dark frames, transom, flush on the shopfront line 2.5 m behind the piers, no canopy, no steps, level forecourt [seen sv 2026-07, sv_S_main_zoom]; setback depth, leaf width [inferred] |
| Wing N (canopied red entry) | OSM entrance=main, level 1, access=private, (-5.9, 48.0) [osm] | red entry box 3.8 m wide, 4 leaves 0.85 m, dark frames, full-height glass with transom, red surround 0.4 m and lintel; flat concrete canopy (0.5 m fascia, ~10.5 m wide) on 2 square concrete columns (0.45 m); full-width flight of 6 steps with steel rails left and centre; dark storefront glazing either side of the box [seen sv 2026-08, sv_wingN_zoom: pano 18 m N of the wing end]; canopy width/depth, box centre x -5.0, side stair and retaining walls omitted [inferred] |
| E end | OSM entrance=yes, level 0, access=private, (32.2, 15.2) [osm] | glazed double door (2 leaves, grey frame, transom) flush under the stair strip, no canopy, no steps; second solid grey single door 3.4 m north [seen sv 2026-08, sv_E_end_zoom]; leaf widths [inferred] |
| W end | no OSM node | solid grey single door 1.0 m at the north corner base [seen sv 2026-08, sv_W_end]; exact u [inferred], ramp/rail beside it omitted |

The old bar-north red box (x 4.5..10, y 23.75) was removed: sv_wingN shows the canopied red entry at the wing end, and the old door heads were mis-set. Whether the UCalgary news photo showed the bar north face is unresolved [inferred].

OSM node (76.7, -26.4), entrance=yes, lies 30 m outside the footprint: not modelled.

## Known gaps
- Still [inferred]: courtyard faces, north face of the north bar, the wing from W/E, the link east face, the S bar W/E ends, side stair and retaining walls at the wing steps, red box centre x.
- Ground floor mullion spacing (3 m) and glass colour [inferred].
- Terrain is not modelled: the wing entrance floor sits at z 1.9 over the flat render ground, a plinth fills under the steps.
