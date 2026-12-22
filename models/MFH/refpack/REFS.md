# MFH reference pack

Murray Fraser Hall, University of Calgary, 2800 University Way NW (building 42). Faculty of Law;
completed 1993 as Professional Faculties Building Block B, renamed in 1998. No renovation of the
exterior found up to late 2026 (the Sep 2026 photo spheres match the ~2020 UCalgary hero).
Sources and credits: `../refs/SOURCES.md`.

## Sources and dates

| Ref | Date | View | Use |
|---|---|---|---|
| ../refs/ref1_aerial.jpg (CC BY 2.5) | before 2008, winter | oblique aerial from the SSW | massing, fan plan; cmp `renders/cmp_ref1_aerial.jpg` |
| view_only/sv_NW.png (UC Geospatial photo sphere) | Sep 2026 | from the NW, MacKimmie side | NW face, SW face window rows, F01, pedway; `sv_NW` |
| view_only/sv_S2.png (UC Geospatial) | Sep 2026 | S face from the lawn | two-storey S portico, F03 windows; `sv_S2` |
| view_only/sv_S.png, sv_E_b.png (UC Geospatial) | Sep 2026 | E face from the SE plaza | E portico, F03-F04 window columns; `sv_S`, `sv_E_b` |
| local/refs/outdoor-east/survey_la_mem_1.jpg, _2.jpg, _3.jpg (Apple Look Around) | seen 2026-12-04 | plaza, looking W, SW, S | F01 bands, ribbons, entrance recess, portico; `la_mem1`, `la_mem2` |
| ../BR_CHC_MFH/refs/view_only/sv_SE.png, sv_SE_zoom.png | Sep 2026 | from the ramp S of the pedway | pedway, F01 and F02 at the SW corner |
| City aerial (Pictometry 2026 tiles, local/remodel/aerial_2026/MFH.jpg) | Sep 2026 | top | grey roofs, wide coping, roof units, penthouse outline |
| view_only/sv_E.png, sv_E_a.png | Sep 2026 | - | NOT MFH: the brick block at right is Professional Faculties |
| view_only/vo_uc_hero.jpg (UCalgary) | ~2020 | from the ESE | E face window pairs, light precast base and portal |
| view_only/vo_swann.jpg (UCalgary) | Oct 2021 | NE across Swann Mall | terrace walls, cream cap bands, N tip mass |
| view_only/vo_esri.jpg (Esri) | before 2026 | top | roofs, terraces, penthouse, units, plaza planter |
| view_only/lidar_* (NRCan HRDEM) | 2020 | DSM/DTM | every height below |

Street View: no Google car panoramas around MFH (pedestrian campus), only UC Geospatial photo spheres.
Their reported positions are 2-15 m off, so the cameras in build.py `VIEWS` were fitted to wall corners and
roof lines (errors under 10 px); window positions were then read off by casting rays onto the model's walls.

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

Window rows, all faces: sills 7.0 / 11.5 / 15.9, heads 9.65 / 14.05 / 18.4, one transom 0.9 m under the head,
thin pale aluminium frames, blue-teal glass [seen la_mem1, la_mem2, sv_NW: the rows agree within 0.1 m].
Precast runs up to the F02 sill (6.9), brick above it [seen, all three].

- **S face** (y -35.7): two-storey cream portico (to 11.1, just under the F03 sills): 1.2 m piers every 6.5 m, 0.5 m
  proud E of x 2.5, nearly flush W of it, stepped header; tall glazing 4.7 m wide with a pale green panel at the F02 floor
  [seen sv_S2]. F03: one 5.3 m window of 3 lights per bay [seen sv_S2]. F04 arc: single windows [inferred from sv_NW].
- **E face** (x 22.7): the same portico over three bays from the S corner: glazed, brick, brick [seen la_mem2, sv_S].
  F03 and F04: pair, pair, one 2-light window by the N corner [seen sv_E_b, sv_S, la_mem2].
- **Plaza entrance**, NE corner of the SE block: recess two storeys high, open N and E, brick column 1.2 x 0.95 m on the
  corner, glazed back walls, door pair [seen la_mem2; door position on the W back wall by ray, leaf detail inferred].
  It replaces the single door the model had 5 m away, where the photo shows a plain wall with bike racks.
- **Plaza wall** (x 16.1): F02 two ribbons 7.9 and 8.1 m wide, F03 one, 4 lights each with wide end lights; F01 two
  precast bands with open joints, brick set back below, wall lamps, one 2 m window near the N end [seen la_mem1, la_mem2].
- **SW face**: 3-light windows 4.75 m wide every 6.55 m on F02 and F03, single 1.95 m windows every 3.25 m on the F04
  arc, starting 0.85 m from the W corner. F04 stands flush on F03 for the first 8.8 m (3 windows, brick runs through);
  the F03 coping starts where the arc leaves the wall. F01 precast with 3.6 m windows under them [seen sv_NW]. S of the pedway: two deep windows on F01, ribbon across
  the recessed wall on F02 [seen BR sv_SE]; F03 there and the two short side walls [inferred].
- **NW face**: brick in one plane over F02 to F04, no coping between them, blank but for one 3-light window 5.1 m wide
  per floor (F02, F03, F04) by the W corner [seen sv_NW].
- **Pedway**: light see-through glass (cf_glass_skylight) and a pale blue-green lower band [seen BR sv_SE_zoom, sv_NW]. N wing NW
  walls: brick with cream coping [seen sv_NW, windows inferred].
- **NE terraces** (inner arcs over the lecture theatres): brick and a 0.3 m cream coping; two windows at each end of F02,
  two at the E end of F03, caged ladder on F02 [seen la_mem1, la_mem2]; one per facet on F04, every other on F03
  [seen NE pano Jul 2026, positions inferred].
- **Roofs**: neutral grey membrane, cream coping about 0.5 m wide, louvred box, one long unit, duct stubs [seen City aerial].
- **F01 NE / N wing**: tan precast, big 3 m windows, one per arc facet [seen sv_ne3, Swann].
- **E plaza**: raised paved deck at 3.7 on the F01 rooms, concrete walls, railing, round planter
  [lidar, Esri; wall finish and railing inferred].
- **Roof**: light grey membrane, cream coping, four rooftop units [Esri; sizes inferred], brick
  stair penthouse at the N tip [Esri, lidar, Swann].

## Materials

cf_brick_buff tinted salmon (photo brick 1 : 0.80 : 0.72 [la_mem1], render 1 : 0.80 : 0.68); cf_precast_cream (portico,
bands, coping) and a tan tint for the other F01 and plaza walls; cf_glass_clear tinted pale teal for the transom lights,
darker blue-teal for the panes; cf_glass_skylight (pedway); cf_mullion_silver (frames, rails, lamps darkened); cf_roof_white tinted neutral grey;
cf_pavement (plaza); cf_rooftop_mech. The lo tier merges to brick, cream, glass.

## Known gaps

- Signage, brick control joints, the grated platform in front of the S portico and all but one caged ladder: not modelled.
- The court's S wall (windows, door) is models/STR_MFH_COURT; the round planter on the plaza is models/STR_MFH_CIRCLE.
- ref1_aerial camera fit is rough (near-orthographic photo, few points).

## Entrances (OSM nodes within 30 m of the footprint or plaza rooms; Dec 2026 re-check against sv_E, sv_E_a, sv_E_b, sv_S, sv_L1, sv_NW: trees hide or distance blurs every door, so every look stays [inferred]; no door confirmed or refuted)

Position = OSM node snapped to the nearest wall; leaf count from the `door` tag. All doors:
dark-framed glass with transom, 0.3 m recess, cream returns. No canopy, steps or ramp known.

| ent_ cam | Node (model x, y) | Tags | Model |
|---|---|---|---|
| ent_e | (48.8, -6.6) | entrance=yes, door=hinged, level 0, wheelchair=yes | plaza-room E wall, pair of doors [pair inferred], opener post |
| ent_s | (26.9, -21.5) | same | plaza-room S wall, single door, opener post |
| ent_plaza | (16.2, -9.6) | entrance=yes, level 1 | entrance recess in the NE corner of the SE block (door pair at about (19.4, -13), z 3.7), 4 m from the node [seen survey_la_mem_2] |
| ent_nw | (-33.7, 9.7) | entrance=yes | NW arc facet, single door at ground z 2.6 (render ground hides the grade) |

Not modelled: exits (5.2, 25.4) and (20.4, 16.8) (entrance=exit); nodes of CHC/Craigie
(-40.7..-33, -30..-47) and beyond the plaza (33.7, 22.3), (40.1, 25.8).

## Dec 2026 photo check (view-only SHOTS: sv_E*, sv_S, sv_L1, sv_NW)

- [seen sv Sep 2026] orange-tan brick with cream bands/parapet, dark teal glazing, 3-4 storey window grid (2 lights per bay), low planter wall + pipe railing at the plaza base: match the model, nothing changed.
- [inferred] all doors (E, S, L1, NW): none resolvable. OSM doors not modelled and not checkable: (-40.7,-30.4), (-43.3,-29.8), (-33.3,-47.2), (40.1,25.8), (33.7,22.3).
- sv_Sfar is Craigie Hall, not MFH. No free Commons/Mapillary photo found.
- VIEWS["sv_E"] (pano 51.0768267,-114.1277004) does not register: pano coords are off 8-15 m, no usable overlap found, no cmp kept.
