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
| ../refs/ref1_msc_summer.jpg (Commons, public domain) | c. 2005 | SE drum, tower SE2 | committed cmp; predates the towers and drum as they are now |
| Google Street View, UC Geospatial panoramas | May-Jul 2026 | SE (drum, towers, SW part through trees), NW (W part, drum), N corner, SW (through trees), E patio | facade layering, tower/drum heights; `refs/view_only/sv_*.jpg` |
| Google Street View, pano K024iQmCGemxJE5BV-hqFQ (51.0777032,-114.1315345) | May 2014 | SE bays: both towers, drum, both door pairs, F1-F2 wing at left | [seen sv 2014-05] entrances, frame/glass/wall colours; `refs/view_only/sv_gpu_SE_*.jpg`, cmps `renders/view_only/cmp_vo_sv_se_h*.jpg` |
| Google Street View, "Choose UCalgary" user panoramas | Oct 2022 | SE entrance close up | drum, curtain walls, tower tops |
| Flickr hhs/6040430028 (all rights reserved) | 2011 | SE frontal | storey bands (view only) |
| NRCan HRDEM 1 m DSM/DTM mosaic | 2020 | roof | every height and terrace outline |
| Esri World Imagery zoom 20 | recent | roof | outlines, skylights, dome, pyramid, rooftop units |
| OSM way/4973040 | - | footprint | F1/F2 outer walls, tower and drum bumps |
| UCalgary floor plans (`plans/`) | 2020 | - | storey count; F3/F4 outlines agree with the DSM within 2-4 m |

Street View worked through the `agent-browser` skill (Maps URL `map_action=pano`); trees hide
most of the SE face west of the towers, the SW face and the NE wing. No free-licence photo of any
face other than ref1 was found (see `../refs/SOURCES.md` for the searches).

## Massing

| Item | Value | Source |
|---|---|---|
| Storeys | 4 above the SE plaza, B1 below | [seen] [plan] |
| F2 / F3 / F4 floor, F4 roof | 4.5 / 8.9 / 12.9 / 17.3 m | [lidar] roof levels 8.9, 12.9, 17.3 |
| F1/F2 outer walls | OSM ring, 5 cm in from MacEwan Hall | OSM |
| E-corner patio on the F1 roof (4.5 m) | u 29.5-48.9, v -33.6 to -23 plus u 29.5-38.5 up to v -10 | [lidar] [sat] [seen] |
| F3 (roof 12.9) | reaches the outer wall on the SE band, the NW band and the W wing; steps 4.6 m in over a F2 terrace on the S half of the SW face and a notch at v -3..6; the NE wing (u > 21-27) stays at F2 | [lidar] [sat] |
| F4 (roof 17.3) | cross: u -27.8..10.5 for v -5.5..29, u -35.8..20.3 for v -28.2..-5.5 | [lidar] [sat] |
| Vault skylight | 8.5 x 40 m along v at u -9.25, ridge 20.3 m | [lidar] [sat] |
| Stair towers | 4 half-round, r 2.35, flat tops 16.1 m (DSM flat 16.1 over each tower) | [lidar] [seen 2022/2026: taller than the drum]; the c. 2005 and 2011 photos show them at about F3-fascia height, so they were raised in a renovation [inferred] |
| Glass drums | SE r 3.65, NW r 3.75, glass to 12.3, cap to 13.05, mast | [lidar 12.9] [seen 2022/2026]; older photos show a lower drum |
| Entrance bays | glass curtain walls between the towers, 0-12.9 m | [seen SE] [inferred NW, partly seen] |
| Dome, pyramid skylight | on the NE wing's F2 roof, dome top 12.2 | [sat] [lidar] |
| Raised roof block | NE wing, u 28-37.2, v 7-13, 10.8 m | [lidar]; what it is [inferred] |
| Rooftop units on F4 | six boxes 0.7-1.1 m | [sat] [lidar]; sizes [inferred] |

## Facades

Every storey edge uses one recipe [seen SE (2011, 2026), NW W part (2026)]; the SW face, the NE
wing and the N corner are [inferred] from it (partly seen through trees):

- F1 0-3.4: dark glazing 1.2 m behind cream piers (about 7.5 m apart, square; round columns
  seen on the SW face), mullions 1.5 m, one transom. On the NW face the glazing looks almost
  flush with the piers [seen]; modelled with the same recess.
- 3.4-5.2 deep cream band; F2 ribbon window 5.2-7.6 (recessed 0.15, bronze mullions 1.5 m);
  cream band 7.6-8.9, a bronze coping where no F3 wall continues the face.
- F3 and F4: cream upstand 0.9 m, glazing leaning in 1.3 m with bronze bars, bronze fascia 0.6 m
  [seen SE 2011; the blue rims in the satellite]. Whether every F3 edge slopes is [inferred].
- Towers: plain light concrete [seen]; their raked tops are modelled flat.
- Patio: bronze coping and a rail along the open SE and NE edges [seen sat; rail inferred].

## Known gaps

- The N corner (2026 Street View) shows a taller glass storey under a single deep band, not the
  F1/F2 recipe; not modelled.
- Dark-bronze cylinders seen next to the SE towers above the curtain walls (2022) are not modelled.
- The ground rises 1-3.7 m to the NW; the model keeps a flat base at z = 0.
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

Colours [seen sv 2014-05, SE bays and wing]: precast is buff grey (tint 0.80, 0.77, 0.72), towers light warm
grey, glazing dark and reflective (glass tint 0.62, 0.66, 0.72), curtain-wall/drum/door frames dark bronze (not
silver). Wing rhythm (dark F1 glazing behind piers, deep band, ribbon window, band) matches the photo.
Still [inferred]: raked tower tops (modelled flat; photo shows a slanted top), NW doors, F1 pairs (SE_E, NE_G),
NW face colours; banners and signs are temporary and not modelled. Transom heights (3.4, 6.6, 9.8) not re-measured.
