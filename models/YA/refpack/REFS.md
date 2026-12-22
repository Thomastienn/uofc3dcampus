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
| Storeys | 7 (first window row starts at 3.75 m, then 6 x 2.867 m; soffit of the setback 3.2 m) | [osm levels=7], [seen]; levels read off the rectified photo sv_S_west |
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
| Panel faces (S front, S bar north, N bar south and north) | light grey-white smooth panels, cells of 1.436 m x 3 courses per storey, a joint right round at each storey; window unit = wide pane with pale green-grey blind over a dark spandrel, narrow vent over a dark, a red and a dark 0.4 m square; units follow one rule that repeats every 8 cells from the left end (`RULE` in build.py) [seen: S front sv_S_west + sv_S_main 2026-07, S bar north sv_E_end 2026-08, N face sv_wingN_zoom + sv_W_end 2026-08; N bar south: same rule inferred, panels seen sv_SW_wall 2026-07]. Blind heights random |
| Ground storey under them | set back about 2.5 m behind square piers every 4 cells [seen S, S bar north, N face; depth and the other faces inferred]; dark shopfronts on the S front, dark grey wall elsewhere [seen sv_E_end]; red wall and grey door at the W end of the S front [seen sv_SW_wall 2026-07] |
| Link | pale glass bands over dark spandrels, one per storey [E face seen sv_E_end 2026-08 above the trees; W face inferred], glazed ground storey with columns [inferred] |
| Bar ends | blank pale cream wall 1 m thick, 0.3 m above the parapet; one 3 m stair strip of 3 lites with a grey spandrel and a low transom row per storey; grey steel door beside it on both E ends and near the N corner of the N bar's W end [seen sv_E_end, sv_E_end_zoom, sv_W_end 2026-08]; W end of the S bar [inferred] |
| Notches beside the end walls (N side) | set back 1 m, dark glass between grey spandrels [seen sv_E_end, sv_W_end 2026-08] |
| North wing | roof 7.1 m with panel fascia and a thin eave 1 m out on 3 sides [seen aerial 2026-09, sv_wingN_zoom]; long sides glass over concrete [inferred] |
| Roof | grey membrane, brown paver ring round each bar, plant and ducts at both junctions [seen aerial 2026-09]; heights [inferred] except 2.4 m [lidar] |

## Entrances (OSM node ids not retrieved: Overpass blocked; positions from osm_doors.py)
| Door | Position | Model |
|---|---|---|
| S main | OSM entrance=main, covered=yes, wheelchair=yes, level 0, node at (-3.6, -31.9) [osm] | 2 leaves (1 pair), dark frames, transom, flush on the shopfront line 2.5 m behind the piers, no canopy, no steps, level forecourt [seen sv 2026-07, sv_S_main_zoom]; setback depth, leaf width [inferred] |
| Wing N (red portal) | OSM entrance=main, level 1, access=private, (-5.9, 48.0) [osm] | porch under the wing roof: 2 round concrete columns, red portal 5.7 m wide (0.4 m posts) with 2 double doors, dark glass to its W, platform with 2 stepped seats all round, 6 risers with 2 rails in front of the doors [seen sv_wingN_zoom 2026-08]; glazed end 4.8 m behind the fascia, sizes from the fitted camera [inferred]; benches and bins omitted |
| E end | OSM entrance=yes, level 0, access=private, (32.2, 15.2) [osm] | glazed double door (2 leaves, grey frame, transom) flush under the stair strip, no canopy, no steps; centred in the stair strip; solid grey single door just north of the strip [seen sv 2026-08, sv_E_end_zoom]; leaf widths [inferred] |
| W end | no OSM node | solid grey single door 1.85 m from the north corner, 0.72 m over the ground: concrete landing, 4 risers down to the N along the wall, dark picket railing [seen sv_W_end 2026-08]; sizes from the fitted camera, riser count from the height [inferred] |
| S bar E end | no OSM node | grey steel door just N of the stair strip [seen sv_E_end 2026-08] |

The old bar-north red box (x 4.5..10, y 23.75) was removed: sv_wingN shows the canopied red entry at the wing end, and the old door heads were mis-set. Whether the UCalgary news photo showed the bar north face is unresolved [inferred].

OSM node (76.7, -26.4), entrance=yes, lies 30 m outside the footprint: not modelled.

## Known gaps
- Still [inferred]: the link's W face, the W end of the S bar, the wing's long sides, depth of the setbacks and of the porch.
- A slat canopy stands along the W face of the link [seen aerial 2026-09]; no photo shows its height, so it is not modelled.
- The wing floor sits at z 2.7, 6 risers over the drawn ground (1.6); LiDAR gives 1.9 there.

## Changes 2026-12-21 (facade round)
Side windows on the bar ends removed; stair strips readable; random window offsets replaced by the real 8-cell rule; S bar north
was a glass wall from an undated photo, now the panel facade that Street View Aug 2026 shows; wing entrance rebuilt as a porch;
roof grey, ducts added; walls start at the drawn ground (check:ground passes).

Second pass, same day: the soffit, setback wall and S shopfront stop inside the end walls (they were flush with the outer face and drew
dark lines on the blank ends, which sv_E_end, sv_E_end_zoom and sv_W_end of Aug 2026 show plain); W end door raised on its side stair and
moved 0.75 m S to match sv_W_end; porch steps and seats have pale treads over grey risers [seen sv_wingN_zoom 2026-08].

Shop names on the S shopfront, "STARBUCKS COFFEE" and "Domino's" with its tile, are modelled [seen sv_S_main_zoom, Jul 2026].
