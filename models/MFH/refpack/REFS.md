# MFH reference pack

Murray Fraser Hall, University of Calgary, 2800 University Way NW (building 42). Faculty of Law;
completed 1993 as Professional Faculties Building Block B, renamed in 1998. No renovation of the
exterior found up to late 2026 (the Sep 2026 photo spheres match the ~2020 UCalgary hero).
Sources and credits: `../refs/SOURCES.md`.

## Sources and dates

| Ref | Date | View | Use |
|---|---|---|---|
| ../refs/ref1_aerial.jpg (CC BY 2.5) | before 2008, winter | oblique aerial from the SSW | massing, fan plan; cmp `renders/cmp_ref1_aerial.jpg` |
| view_only/sv_se2.png (UC Geospatial photo sphere) | Sep 2026 | SE corner from the S walk | S colonnade, E face brick and windows |
| view_only/sv_nw4.png (UC Geospatial) | Sep 2026 | from the NW, MacKimmie side | NW face, SW face, pedway to CHC |
| view_only/sv_ne3.png (UC Geospatial) | Jul 2026 | from the NE lawn | F01 NE side, terraces, N tip |
| view_only/sv_s1.png (UC Geospatial) | Sep 2026 | S face behind trees | colonnade piers, tall glazing |
| view_only/vo_uc_hero.jpg (UCalgary) | ~2020 | from the ESE | E face window pairs, light precast base and portal |
| view_only/vo_swann.jpg (UCalgary) | Oct 2021 | NE across Swann Mall | terrace walls, cream cap bands, N tip mass |
| view_only/vo_esri.jpg (Esri) | recent | top | roofs, terraces, penthouse, units, plaza planter |
| view_only/lidar_* (NRCan HRDEM) | 2020 | DSM/DTM | every height below |

Street View: no Google car panoramas around MFH (pedestrian campus); the UC Geospatial photo
spheres worked in headless Chrome. Their reported positions are 8-15 m off against the model, so
the cameras in build.py `VIEWS` were moved by eye.

## Frame and heights

z = 0 = F01 floor at the E forecourt = viewer base for MFH (`data/terrain.json` -3.5, 1105.8 m asl),
0.15 m above the LiDAR datum. All heights [lidar] unless marked. (The old model used z = 0 at
1108.2 m, 2.4 m higher.)

| Part | z | Note |
|---|---|---|
| ground E forecourt / S walk / N lawn / W | 0.0 / 1.3-1.6 / 2.5 / 2.2 | ramp under the pedway 0.2-0.6 |
| E plaza deck (over F01 rooms) | 3.7 | DSM 3.7-4.3, DTM interpolated under it |
| F01 roof terraces (NE lecture wing, SW corner) | 6.35 | F01 holds a mezzanine (M1) |
| F02 roof terraces | 10.75 | |
| F03 roof terraces | 15.15 | |
| F04 main roof | 19.55 | parapets +0.65 [inferred from edge cells 19.9-20.5] |
| stair penthouse N tip | 22.9 | 5 x 4.5 m [Esri; size inferred] |
| floors F02 / F03 / F04 | 6.0 / 10.4 / 14.8 | [inferred]: 4.4 m storeys under the roofs |
| pedway to CHC | soffit 5.0, deck 6.0, roof 11.1 | roof [lidar 11.1 along its length; City 3D 1116.89 m]; same levels as models/BR_CHC_MFH |

## Plans

`refpack/plans/` from `extract_plans.py MFH`. OSM way/4976657 = F01 outline. F02, F03 simplified
from the plan outlines (column notches dropped, F02 E-entrance notch at y -16..-12 dropped, F02
pedway stub removed: the pedway is its own part). F04 = plan outline (fan between two arcs).
Plan/OSM IoU 0.49-0.73 comes from the setbacks, not from an offset.

## Faces

- **S face** (y -35.7): F01 light precast colonnade, 1.2 m piers 0.4 m proud every 6.5 m with
  tall dark glazing and a transom [seen sv_se2, sv_s1, hero; plan notches]. F02-F03 brick with
  pairs of 2-pane windows [seen hero, sv_se2]. F04 curves back (outer arc) [plan, seen hero].
  The SW corner x -26..-11 is F01 only, with terraces stepping up [lidar, Esri].
- **E face** (x 22.7): F01 precast with piers [plan notches]; cream band at the F02 floor; F02-F04
  brick, window pairs [seen hero, sv_se2]. The white portal frame in the hero is not modelled
  (plain base) [simplified].
- **SW face**: F01 precast with windows, F02-F03 straight brick with window pairs, F04 arc
  [seen sv_nw4]. The pedway joins at F02.
- **NW face**: brick, mostly blank, one stacked window per floor near the W corner [seen sv_nw4];
  F01 precast [seen sv_nw4].
- **NE terraces** (inner arcs over the lecture theatres): brick, cream cap band and cream coping;
  sparse windows: one per facet on F04, every other facet on F03, none on F02 [seen sv_ne3, Swann;
  exact positions inferred]. Caged ladders not modelled.
- **F01 NE / N wing**: tan precast, big 3 m windows, one per arc facet [seen sv_ne3, Swann].
- **E plaza**: raised paved deck at 3.7 on the F01 rooms, concrete walls, railing, round planter
  [lidar, Esri; wall finish and railing inferred].
- **Roof**: light grey membrane, cream coping, four rooftop units [Esri; sizes inferred], brick
  stair penthouse at the N tip [Esri, lidar, Swann].

## Materials

cf_brick_buff tinted (1.0, 0.9, 0.95) for the salmon brick (cf_brick_red read too orange; photo
brick r:g:b about 1 : 0.78 : 0.63 [sv_ne3, sv_nw4]); cf_precast_cream (piers,
coping, bands) and a darker tan tint for the F01 walls; cf_glass_green tinted dark teal;
cf_mullion_black; cf_roof_white tinted light grey; cf_concrete_grey (plaza walls, pedway deck);
cf_pavement (plaza); cf_rooftop_mech. The lo tier merges to brick, cream, glass.

## Known gaps

- E face portal frame, E entrance recess, caged ladders and signage not modelled.
- ref1_aerial camera fit is rough (near-orthographic photo, few points).

## Entrances (OSM nodes within 30 m of the footprint or plaza rooms; Dec 2026 re-check against sv_E, sv_E_a, sv_E_b, sv_S, sv_L1, sv_NW: trees hide or distance blurs every door, so every look stays [inferred]; no door confirmed or refuted)

Position = OSM node snapped to the nearest wall; leaf count from the `door` tag. All doors:
dark-framed glass with transom, 0.3 m recess, cream returns. No canopy, steps or ramp known.

| ent_ cam | Node (model x, y) | Tags | Model |
|---|---|---|---|
| ent_e | (48.8, -6.6) | entrance=yes, door=hinged, level 0, wheelchair=yes | plaza-room E wall, pair of doors [pair inferred], opener post |
| ent_s | (26.9, -21.5) | same | plaza-room S wall, single door, opener post |
| ent_plaza | (16.2, -9.6) | entrance=yes, level 1 | notch facet onto the plaza deck (z 3.7), single door |
| ent_nw | (-33.7, 9.7) | entrance=yes | NW arc facet, single door at ground z 2.6 (render ground hides the grade) |

Not modelled: exits (5.2, 25.4) and (20.4, 16.8) (entrance=exit); nodes of CHC/Craigie
(-40.7..-33, -30..-47) and beyond the plaza (33.7, 22.3), (40.1, 25.8).

## Dec 2026 photo check (view-only SHOTS: sv_E*, sv_S, sv_L1, sv_NW)

- [seen sv Sep 2026] orange-tan brick with cream bands/parapet, dark teal glazing, 3-4 storey window grid (2 lights per bay), low planter wall + pipe railing at the plaza base: match the model, nothing changed.
- [inferred] all doors (E, S, L1, NW): none resolvable. OSM doors not modelled and not checkable: (-40.7,-30.4), (-43.3,-29.8), (-33.3,-47.2), (40.1,25.8), (33.7,22.3).
- sv_Sfar is Craigie Hall, not MFH. No free Commons/Mapillary photo found.
- VIEWS["sv_E"] (pano 51.0768267,-114.1277004) does not register: pano coords are off 8-15 m, no usable overlap found, no cmp kept.
