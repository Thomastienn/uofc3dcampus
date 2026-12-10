# SB reference pack

Science B, University of Calgary (tower opened 1971; Chemistry and Physics). 834 Campus Place NW.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from the floor plans in `plans/`.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/539325875
(51.0794614, -114.1293176). z = 0 is the S lobby floor (1111.2 m asl, HRDEM).

## Photos

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/ref1_daderot.jpg | CC0 (Daderot, 2013-09-20, Sony RX100, 31 mm equiv.) | S face of the tower from the S plaza, ~45-60 m out, eye height, looking NNW | Cream ribbed precast, narrow slit windows single and paired in vertical columns with some rows blank, 5 rows over the ground storey; glazed lobby under a grey fascia/canopy; glazed SW wing with a stone pier at its SE tip and doors W of it; dark red-brown brick E wing with the "SCIENCE B" sign |
| ../refs/view_only/vo_sv_s.jpg | Google Street View (UC Geospatial, Jul 2026), view only | Same view from the pano at (-3.3, -63.6), heading 340 | Confirms ref1 in 2026; pier at the SW wing SE tip |
| ../refs/view_only/vo_ucalgary_hero.jpg | UCalgary, view only | N long face from the NW lawn, far | Window pairs, red-brown brick ground storey, 5 window rows |
| ../refs/view_only/vo_st_drone_full.jpg | UCalgary drone pano, view only | Tower from the ENE, high | E face: no ribs, staggered panels, sparse slot windows; roof membrane, light-grey penthouse, 3+ stacks; E-wing pods in brick |
| ../refs/view_only/esri/*.jpg (z19) | Esri, view only | Roof | Penthouse blocks, gravel podium roofs |

## Heights (NRCan HRDEM 1 m LiDAR, 2020: refs/view_only/lidar_heights.txt)

z = 0 is the S lobby floor (1111.2 m asl). Tower roof 24.8 (DSM 29.1 over the 1107.03 datum),
cap band 1.1, penthouse +3.7, duct housings +1.8, stack tops 31.8 [lidar]. Podium roof 4.2,
parapet 4.7; low block N of the tower 6.5 [lidar]. Grade falls to the SE (plinth to -6.2).
5 window rows over the ground storey [seen ref1, SV].

## Massing

| Item | Value | Mark |
|---|---|---|
| Podium footprint | OSM ring (plan F01 vs OSM IoU 0.844) | [plan] OSM |
| Tower footprint | plan F02-F06 ring, 3.6 m end bays with recessed corners | [plan], [seen] drone |
| Penthouse P1 | plan P1 rings, light grey | [plan], [seen] drone |
| Exhaust stacks | three boxes | [seen] drone count; positions [inferred] |
| Low block N of tower | OSM tab, brick | [lidar] height; cladding [inferred] |

## Faces

- **Tower N/S**: 0.3 m precast ribs at 1.25 m, slit windows 0.75 x 1.7 m in columns of singles and pairs [seen ref1, SV S, N].
  Rib and window positions are a seeded random pattern, not a bay-by-bay copy [inferred].
- **Tower E/W**: staggered plain panels, narrow slots [seen drone E, SV W]. N ground storey brick with small windows [seen SV N].
- **Podium S**: lobby front and SW wing E face glazed with a grey fascia, stone pier at the SW wing SE tip [seen ref1, SV S];
  E wing S face brick with a glazed level-0 entrance and canopy near x 20.5 [seen SV SE]; SW wing long S face ribbon window [inferred].
- **Other podium walls**: dark red-brown brick [seen SE/W; E and N inferred].
- **Roofs**: tower and penthouse grey membrane [seen drone], podium gravel [seen Esri].

## Entrances

Built with `ak.entrance`; cameras `ent_lobby`, `ent_SW`, `ent_E`, `ent_N1`, `ent_N2`, `ent_EE`. OSM nodes sit on wall vertices, so door
positions along the walls are [inferred].

| Entrance | Node | Look |
|---|---|---|
| S lobby front (main) | none; bay [inferred] | 4 glazed leaves with transom in the storefront under the grey fascia [seen ref1: glazed front] |
| SW wing entrance corner | (-22.9, -47.6) door=double wheelchair=yes level 1 | Glazed pair, transom, in the 2.5 m corner wall [inferred] |
| E wing S face | (20.5, -31.0) door=double wheelchair=yes level 0 | Glazed pair, transom, concrete canopy, opener post, floor -0.7 [seen SV SE: glazed entrance and canopy]; moved from x 13.5-17.5 to the node |
| N tab W face (2) | (0.2, 11.5) hinged wheelchair=no; (0.3, 35.5) | Single glazed door in brick [inferred] |
| E wing E end | (27.0, -18.0) hinged wheelchair=limited level 0 | Single glazed door in brick [inferred] |

Not modelled: node (-48.8, -20.6) level 1 double wheelchair=no (3 m inside the podium footprint, no wall there); nodes (-23.5, -65.0) and (-12.6, 67.2) (15 and 26 m off the footprint).
