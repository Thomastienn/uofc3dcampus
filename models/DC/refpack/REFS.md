# DC reference pack

Dining Centre (building 7, 124 University Gate NW), University of Calgary. Built 1965;
architect Alberta Dept. of Public Works, contractor Poole Construction (UCalgary Facilities
page). Interior renovated 2018 as "The Landing". Maclean's calls it "tent-like".

Marks: **[seen]** = visible in a listed photo or the satellite, **[plan]** = from the floor plans,
**[data]** = City of Calgary 3D Buildings, **[lidar]** = NRCan HRDEM 1 m DSM/DTM 2020 (view-only raster, `lidar_heights.py`), **[sat]** = Esri satellite, **[inferred]** = deduced, not seen, **[aerial]** = City aerial. Model frame:
metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/25603078 (51.0758705, -114.13348).

## What changed on 2026-12-21

The first model was drawn from one entrance photo and had the wrong roof, faces and dock. Street View (it needs a headed
browser) and the 2026 City aerial now show every side but the N and NE courtyard faces.

| Part | Now | Source |
|---|---|---|
| Massing | Regular octagon (8.4 m) plus a lower block 7.2 m wider on the SSW, SSE and ESE sides (7.4 m); before: one hipped roof with a single eave | LiDAR 2020, City aerial Sep 2026 |
| Roof | Neutral grey membrane, white raised rib from each drum corner, white coping, rib across the drum, rust and silver units | City aerial Sep 2026 |
| W, NW faces | White piers every 3.33 m, tall gabled windows (3 x 2 lites) under a folded eave, blank panel, low 3-lite windows; before: full-height dark glass | sv_W, sv_NW May 2014; hero 2020-04; the eave folds are unchanged in the 2026 aerial |
| NW vestibule | 9.2 x 5.6 m, clear gables up to the canopy, doors with a wide mid rail; canopy of four bays, 13.3 m wide | hero 2020-04, sv_NW May 2014, City aerial 2022-2026 |
| SSW face | Stucco panel wall, three dark windows, entrance between white fins under an accordion canopy | sv_SSW May 2014; canopy also in the 2026 aerial |
| SSE face | Stucco panel wall, six tall windows, five louvres, low terrace | sv_SSE, sv_SE_wing Aug 2026 |
| Dock | Three dock doors on the N face of the wing (before: one on the E face), covered strip with a raised platform along the ESE wall | sv_dock May 2014; roofs in the 2026 aerial |

## Photos and data

Committable: `../refs/ref1_aerial.jpg` (Qyd, CC BY 2.5, crop of File:UofC-Aerial.JPG), about 2006, from the S.

View only (`../refs/view_only/`, dates and URLs in SHOTS.md): Street View of the W, NW, SSW and ESE sides (May 2014) and of
the SSE side and wing (UC Geospatial, Aug 2026); UCalgary hero photo of the NW entrance (upload 2020-04);
City of Calgary aerial, 16-18 Sep 2026, 0.094 m/px (`aerial_2026.jpg`, original in `local/remodel/aerial_2026/DC.jpg`).
The 2014 photos count only where the hero photo or the 2026 aerial agrees; nothing newer shows those faces from the ground.

## Plans

- F01 outline vs OSM IoU 0.93; the sheet footprint centroid is within 0.4 m of OSM (offset
  (0.34, -0.27) m). The satellite agrees with OSM, so the plan is not used for placement.
- F02 is a 452 m2 octagonal mezzanine inside the central drum [plan].
- B1 is a full basement with tunnels N (International House) and S [plan]; below grade, not
  modelled.

## Massing

| Item | Value | Mark |
|---|---|---|
| Centre | (-0.5, -1.1), first corner at 7.5 deg | best fit to the DSM: drum IoU 0.96, upper roof 0.95 [lidar] |
| Upper block | Regular octagon, circumradius 30.5; roof 8.4, coping 8.85 | [lidar], [aerial] |
| Folded eave | Faces NE, N, NW, W, SW: 7 folds a side (drains every 3.5 m), 1.85 m out, soffit 7.0-7.6, 0.35 thick | plan [aerial]; heights [seen sv_W], [lidar] |
| Lower block | Walls at apothem 35.4 on SSW, SSE, ESE, ending square to the faces; roof 7.4, coping 7.95 | [lidar], [aerial], sv_SSE gives 7.96 |
| Drum | Regular octagon, circumradius 12.9; roof 11.75, coping 12.05; no windows | [lidar], [aerial] |
| Loading wing | 13.2 x 6.9 m, square to the ESE face, coping 7.95 | [lidar], [aerial] |
| Covered strip | 1.7 m wide along the ESE wall, roof 6.9 | [lidar], [aerial], [seen sv_dock] |
| N vestibule | OSM / City 3D box, 3.3 m high; walls blank | height [lidar]; walls [inferred] |
| Link to IH | Half of it, 5.8 m high, pale roof; walls blank | height [lidar], roof [aerial]; walls [inferred] |

The satellite and the aerials show the roofs 2-3 m off to the W or N (lens lean), so positions come from the DSM.
OSM way/25603078 is the outline of the eaves, up to 1.6 m off the DSM on the SSE side.

## Facades

| Face | Treatment | Mark |
|---|---|---|
| W | Piers, gabled windows, blank panel, low windows, black wall lights | [seen sv_W, 2014-05] |
| NW | Same; the low windows also beside the vestibule | [seen hero 2020-04, sv_NW 2014-05] |
| N | Same as W | eave [aerial]; walls [inferred] |
| NE, SW | Same without the low windows: the ground is 1 m higher there | eave [aerial]; walls [inferred] |
| SSW | Three windows, panel joints, S entrance | [seen sv_SSW, 2014-05] |
| SSE | Six windows, louvres, panel joints, terrace | [seen sv_SSE, 2026-08] |
| ESE, wing N | Dock doors, window, door on a platform, ribbon window | [seen sv_dock, 2014-05] |
| Wing E, S | Blank stucco with panel joints | [seen sv_dock, sv_SE_wing] |
| End walls of the lower block | Blank | [inferred] |

Walls use `cf_trim_white`, slightly tinted: the real stucco is smooth and white, and the stucco and precast textures look dirty beside it.

## Heights

Datum: the 10th percentile of the ground outside the walls is 1107.31 m; z = 0 is the NW grade, 0.1 m lower. Ground by
side [lidar]: N +0.4, NE +1.6, E +1.9, SE +1.7, S +1.5, SW +1.5, W +0.5, NW 0. The render ground is flat, so doors on the
other sides sit at their own grade and the walls run down to z = 0.

## Entrances (all via `ak.entrance`; OSM node ids unavailable: Overpass blocked, positions from osm_paths.json)

| Door | OSM position (model frame) | OSM tags | Look |
|---|---|---|---|
| NW main | (-15.8, 30.1), (-19.6, 27.9) | entrance=main, level 0.5, wheelchair=no | [seen hero, sv_NW]: two white double doors 3.33 m apart, 2 x 2 lites a pair, glazing between and to the right |
| N annex | (2.7, 29.0), W face of the N vestibule | yes, hinged, level 0, wheelchair=yes, access permissive | [inferred]: double glass doors, small canopy, opener post |
| N link | (18.4, 24.2), W face of the link | yes, hinged, level 1, wheelchair=yes, automatic_door=no | [inferred]: single glass door, opener post |
| S | (-6.5, -35.5), SSW face | yes, level 0.5 | [seen sv_SSW]: door between white fins, accordion canopy 9 m wide; leaf count [inferred] |
| SW exit | (-29.2, -12.6), SW face; drawn 1.1 m off, in a bay | exit, double, wheelchair=no | [inferred]: double glass doors |
| NE emergency x2 | (20.7, 20.1), (31.0, 6.9), NE face; drawn up to 1.8 m off, in a bay | emergency, access private | [inferred]: single solid dark door |
| Dock | wing N face | none in OSM | [seen sv_dock]: three dock doors, one in a projecting shelter |

Not modelled: (20.9, 39.1) emergency and (39.2, 37.5) main, on the neighbour to the N. Also left out: the planters by the NW
posts, the bollards and bins at the dock.
The name board on the wing's end face ("DINING CENTRE") is modelled [seen sv_dock, May 2014; only "...CENTRE"
legible, the first word from the building's name; size and place measured off that one picture].
Cameras: `ent_<face>` and `vo_<face>` in `build.py`; before and after of the NW door: `renders/cmp_ent_NW_before_after.jpg`.
