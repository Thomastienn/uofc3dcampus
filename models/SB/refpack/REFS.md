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
| ../refs/view_only/sv_*.png, commons_daderot_DSC00133.jpg (SHOTS.md) | Street View (UC Geospatial 2026, M. Dahlseide 2024), view only; Commons CC0 full size | S lobby, SW wing, SW entrance, E wing S door, W end entrance, tower W face | See Entrances and Faces below |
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
- **Podium S**: lobby front: dark red-brown brick piers at both ends, glazed storefront with transom at 2.6 m, deep grey fascia on 6 slender columns, paving level into the bay [seen commons ref1_daderot, sv 2026-06 sv_lobby_z]
  (fascia underside is slanted up ~1 m in the photo, modelled flat [inferred]).
  SW wing E and S faces: cream split-face stone plinth ~1 m under a 3-row dark grey-green glass grid (mullions 1.3 m, 2 transoms) under a grey fascia [seen sv 2026-07 sv_sw2, commons ref1_daderot];
  stone pier at the SE tip: large coursed block taller than the glass, 2 m wide [seen sv 2026-06 sv_swdoor_z] (the batter is not modelled);
  E wing S face brick with a glazed level-0 pair, thin canopy, handrail left of the doors [seen sv 2024-11 sv_edoorS_z].
- **Colours**: tower precast pale tan-grey, brick muted dark red-brown, fascias and canopies grey [seen commons ref1_daderot, sv]. Mullions are black in the model, grey-green in the SW wing photos [not matched].
- **Other podium walls**: dark red-brown brick [seen SE/W; E and N inferred].
- **Roofs**: tower and penthouse grey membrane [seen drone], podium gravel [seen Esri].

## Entrances

Built with `ak.entrance`; cameras `ent_lobby`, `ent_SW`, `ent_E`, `ent_W`, `ent_N1`, `ent_N2`, `ent_EE`. OSM nodes sit on wall vertices, so door
positions along the walls are [inferred].

| Entrance | Node | Look |
|---|---|---|
| S lobby front (main) | none; bay position [inferred] | 4 glazed leaves, transom, 7-bay storefront, 6 columns, brick end piers, deep fascia, level [seen commons ref1_daderot, sv 2026-06 sv_lobby_z]; leaf count not countable in any photo [inferred] |
| SW wing entrance corner | (-22.9, -47.6) door=double wheelchair=yes level 1 | 3 solid cream leaves, small square vision panel and push bar each, cream frame, no canopy, level, right of the stone pier [seen commons ref1_daderot]; exact leaf width [inferred] |
| E wing S face | (20.5, -31.0) door=double wheelchair=yes level 0 | Glazed pair, transom, grey canopy, opener post, floor -0.7, thin dark handrail ~1 m left of the doors [seen sv 2024-11 sv_edoorS_z]; ramp or steps behind the rail not clear, modelled level [inferred]; opener post [inferred] |
| W end (new) | (-48.8, -20.6) door=double level 1 wheelchair=no | 4 glazed leaves in light frames under a flat grey canopy, brick wing, at grade [seen sv 2026-06 sv_W]; node is 3 m inside the footprint, so the door sits on the W wall (-51.75, -22.9), leaf count [inferred] (4 to 6 panes visible) |
| N tab W face (2) | (0.2, 11.5) hinged wheelchair=no; (0.3, 35.5) | Single glazed door in brick [inferred]; no photo (sv_nw shows only the far end of the path) |
| E wing E end | (27.0, -18.0) hinged wheelchair=limited level 0 | Single glazed door in brick [inferred]; no photo (SV returns an interior pano) |

Not modelled: nodes (-23.5, -65.0) and (-12.6, 67.2) (15 and 26 m off the footprint).

## Still [inferred]

N tab W doors and E end door (no photo); tower N face (no photo); E wing and N tab brick faces; leaf counts of the lobby and W entrances; lobby fascia slant;
SW pier batter; rooftop layout beyond the drone view. Review images: `renders/cmp_ent_lobby_before_after.jpg`; view-only cmps in `renders/view_only/` (not committed).
