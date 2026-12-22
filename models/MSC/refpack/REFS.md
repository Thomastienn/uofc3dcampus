# MSC reference pack

MacEwan Student Centre ("MacHall"), University of Calgary (building 39, 402 Collegiate Blvd NW).
Completed 1987; architect Maurice Sunderland Architecture, contractor CANA. Home of the Students'
Union. MacEwan Hall (code MH, the 1967 ballroom) adjoins it on the NE and is a separate model.

Marks: **[seen]** in a photo or Street View, **[lidar]** NRCan HRDEM 1 m DSM (2020),
**[sat]** Esri World Imagery, **[plan]** UCalgary floor plans, **[inferred]** deduced, not seen.

## Frames

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973040
(51.0782119, -114.1317099). The building is laid out on a grid rotated 28.8 deg from east;
`build.py` writes every ring in that grid, u along the long SE/NW walls (towards NE), v towards
NW (`L(u, v)` converts). z = 0 is the F1 floor at the SE plaza, grade 1109.25 m [lidar].

The previous model took z = 0 at 1111.94 m (the City's `grd_elev_max`), which is the NW-side
ground; the DSM shows the SE plaza at 1109.2-1109.3 m. With the right datum the City's rooftop
1129.63 m is the vault ridge (20.3 m), not the F4 roof.

## Sources and dates

| Source | Date | Faces | Use |
|---|---|---|---|
| ../refs/ref1_msc_summer.jpg (Commons, public domain) | c. 2005 | SE drum, tower SE2 | committed cmp; same drum and tower as today, seen from the plaza deck |
| Google Street View, UC Geospatial panoramas | May-Jul 2026 | SE (drum, towers, SW part through trees), NW (W part, drum), N corner, SW (through trees), E patio | facade layering, tower/drum heights; `refs/view_only/sv_*.jpg` |
| Google Street View, pano K024iQmCGemxJE5BV-hqFQ (51.0777032,-114.1315345) | May 2014 | SE bays: both towers, drum, both door pairs, F1-F2 wing at left | [seen sv 2014-05] entrances, frame/glass/wall colours; `refs/view_only/sv_gpu_SE_*.jpg`, cmps `renders/view_only/cmp_vo_sv_se_h*.jpg` |
| Google Street View, "Choose UCalgary" user panoramas | Oct 2022 | SE entrance close up | drum, curtain walls, tower tops |
| Flickr hhs/6040430028 (all rights reserved) | 2011 | SE frontal | storey bands (view only) |
| NRCan HRDEM 1 m DSM/DTM mosaic | 2020 | roof | every height and terrace outline |
| City of Calgary aerial, 0.094 m/px | Sep 2026 | roof | parapets, corner blocks, slopes, skylights, pergola, duct, units; leans about 0.19 m per m of height to the WSW |
| Esri World Imagery zoom 20 | older | roof | replaced by the 2026 aerial |
| OSM way/4973040 | - | footprint | F1/F2 outer walls, tower and drum bumps |
| UCalgary floor plans (`plans/`) | 2020 | - | storey count; F3/F4 outlines agree with the DSM within 2-4 m |

Street View worked through the `agent-browser` skill (Maps URL `map_action=pano`); trees hide
most of the SE face west of the towers, the SW face and the NE wing. No free-licence photo of any
face other than ref1 was found (see `../refs/SOURCES.md` for the searches).

## Remodel of 2026-12-21

Measured with cameras fitted to LiDAR points (`VIEWS` in build.py), so heights in the photos are good to about 0.3 m.

| Change | Source |
|---|---|
| NW side (W block and N part of the NE wing): two-storey glass wall 0-7.0 with transoms at 3.8 and 5.5 under one deep band; W block has a ribbon window 9.05-11.1 above | [seen sv26_NW, sv26_N, May 2026] |
| NE wing court (edges at the N door): brown spandrel 3.4-4.6 between two rows of glass | [seen sv26_N, May 2026] |
| F3 is a precast storey with a ribbon window; only F4 has sloped glazing (lean 2.0 m) | [seen sv_gpu_SE May 2014, aerial Sep 2026] |
| F3 stands 1.4 m behind F2 on the SE; NE part of F3 is a separate block (u 11.6-19.5, v 8.8-34.3) | [lidar] [aerial Sep 2026] |
| Corner blocks 2.3 m wide with a 1.2 m outer radius; dark parapet tops 0.5 m wide | [aerial Sep 2026] [seen sv26_N] |
| Round column under the S corner | [seen sv_gpu_SE May 2014] |
| Towers run back to F4 at 16.1 m; a bronze-clad block with a round corner stands behind the inner side of each | [lidar] [seen sv_gpu_SE 2014, sv22_SE_drum Oct 2022]; NW pair [inferred] from the LiDAR shape |
| Flat roof between the towers out to the drum; thin dark drum edge | [aerial Sep 2026] [seen sv22_SE_drum] |
| Pane grids on vault, dome and pyramid; paver strip round the vault; dome moved to u 32.0, v 1.6, r 4.9; pyramid 8 m | [aerial Sep 2026] [lidar] |
| Pergola on the F2 terrace, white duct, units | [aerial Sep 2026]; heights [lidar 11.1] and [inferred] |
| Raised block at u 28-37, v 7-13 removed: in the 2020 LiDAR, gone in the aerial | [aerial Sep 2026] |
| Towers in the same precast as the wings, a little paler | [seen sv_gpu_SE 2014, sv26_NW 2026] |

Raked tower tops: not real. The LiDAR reads 16.1 m from front to back on all four; the slant in the photos is perspective.

## Massing

| Item | Value | Source |
|---|---|---|
| Storeys | 4 above the SE lawn, B1 below | [seen] [plan] |
| F2 / F3 / F4 floor, F4 roof | 4.5 / 8.9 / 12.9 / 17.3 m; parapets 0.45 m higher | [lidar] |
| F1/F2 outer walls | OSM ring, 5 cm in from MacEwan Hall | OSM |
| E-corner patio on the F1 roof (4.5 m) | u 29.5-48.9, v -33.6 to -23 plus u 29.5-38.5 up to v -10 | [lidar] [aerial] |
| Lower block towards MacEwan Hall | roof 7.8, tan ballast, u over 38.5 | [lidar] [aerial] |
| F4 (roof 17.3) | cross, foot of the glazing u -28.9..11.4 for v -5.3..29.3, u -36.9..20.8 for v -29.2..-5.3 | [lidar] [aerial] |
| Vault skylight | 8.5 x 40 m along v at u -9.25, ridge 20.2 m | [lidar] [aerial] |
| Stair towers | 4 half-round, r 2.35, flat tops 16.1 m | [lidar] |
| Glass drums | SE r 3.65, NW r 3.75, glass to 12.75, edge to 13.05, mast | [lidar 12.9] [seen 2022, 2026] |
| Entrance bays | glass curtain walls between the towers, 0-12.9 m | [seen SE] [inferred NW, partly seen] |

## Facades

- SE recipe [seen sv 2014-05, sv26_SE]: F1 dark glazing 1.2 m behind piers 7.5 m apart (head 3.0), F2 ribbon 4.8-7.1,
  F3 ribbon 9.05-11.1, 0.35 m deep, bronze mullions every 1.5 m. SW face, patio walls and the E wing: [inferred] from it.
- NW recipe: see the table above. The W block's SW face is [inferred] from its NW face.
- Precast tint 0.78, 0.765, 0.735 on `cf_precast_cream`; towers 1.15-1.22 times lighter.

## Known gaps

- The SE plaza is a deck 3.1 m above z = 0 and the NW forecourt lies at 3.7 m [lidar DSM; the drum is 10 m tall in every photo].
  The app draws flat ground at z = 0 round the building, so drums, bay doors and towers start there, 3 m too low.
- No photo from 2020 or later: SW face, W part of the SE face at ground level (trees), E patio walls.
- NE junction with MacEwan Hall follows OSM [inferred].
- No signage, banners or posters.

## Entrances (ak.entrance)

OSM entrance nodes on or within 5 m of the footprint (`data/osm_paths.json`). The SE bay doors are [seen sv 2014-05]
(3 m opening: two 0.95 m leaves, sidelight, glazed transom to the 3.4 m band, dark bronze frames, dark
reflective glass); the other looks are [inferred] (same, silver frame on the F1 pairs); positions are [seen] in OSM, moved at most 4 m to sit between piers or beside
the drum. Cameras `ent_<face>`; before/after `renders/cmp_ent_SE_D_before_after.jpg` (before | after this pass).

| Door | OSM (grid u, v) | Model | Mark |
|---|---|---|---|
| SE bay, W of drum | -14.1, -35.8 (level 1) | flush-curtain bay, recess 0.5, bronze frames | position [seen]; look [seen sv 2014-05] |
| SE bay, E of drum | -2.9, -35.6 (level 1) | same | position [seen]; look [seen sv 2014-05] |
| SE face, SW part | -31.0, -34.2 (level 0), modelled at -27.35 | recess 1.2 in the glazing plane, cream returns | position [inferred, moved 3.6 m off a pier]; look [inferred] |
| NW bay, W of drum | -15.4, 38.2 (402 Collegiate Blvd, wheelchair=yes) | as SE bay | position [seen]; look [inferred, copied from SE] |
| NW bay, E of drum | -4.2, 38.5 (same tags) | as SE bay | position [seen]; look [inferred, copied from SE] |
| NE wing N face | 31.4, 26.7 (double, wheelchair=limited) | recess 1.2, as the SE face | position [seen]; look [inferred] |

Skipped: access=private (-22.0, -34.1), (50.4 service), trapdoor (-36.5, -56.8); nodes 9-25 m off the
footprint belong to MacEwan Hall and neighbours.

Colours [seen sv 2014-05, SE bays and wing]: precast is buff grey, towers a little paler,
glazing dark and reflective, curtain-wall/drum/door frames dark bronze (not
silver). Wing rhythm (dark F1 glazing behind piers, deep band, ribbon window, band) matches the photo.
Still [inferred]: NW doors, F1 pairs (SE_E, NE_G); banners and signs are temporary and not modelled.
