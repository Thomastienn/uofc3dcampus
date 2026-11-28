# SB reference pack

Science B, University of Calgary (tower opened 1971; Chemistry and Physics). 834 Campus Place NW.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from the floor plans in `plans/`.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/539325875
(51.0794614, -114.1293176). z = 0 is the floor of storey 01 (ground).

## Photos

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/ref1_daderot.jpg | CC0 (Daderot) | N long face of the tower, from the NW plaza ~45 m out, eye height | Cream precast with close vertical ribs, narrow punched windows in an irregular grid, 5 storeys above a recessed glazed ground storey; lobby glazing + dark canopy at mid face; brick ground storey further W with "SCIENCE B" sign; low glazed block with stone pier in front of the E half |
| ../refs/view_only/vo_ucalgary_hero.jpg | UCalgary, view only | N long face from the NW lawn, far | Same face: regular window pairs, red-brown brick at the ground storey, 6 storeys total |
| ../refs/view_only/vo_esri_z19.jpg | Esri, view only | Roof, vertical | Tower roof with raised mechanical blocks; podium roofs; E wing with 4-5 raised pentagonal "pod" roofs edged in red-brown brick; white membrane roof just E of the tower |

Imagery note: in the Esri image the tower roof sits ~9 m W of the plan/OSM tower (roof lean of an
off-nadir image plus a few metres of imagery shift); ground features match OSM within ~3 m. OSM and
the plans were trusted.

## Massing

| Item | Value | Mark |
|---|---|---|
| Podium footprint | OSM ring (plan F01 vs OSM IoU 0.844: F01 lacks the N link tab x 3.5-28, y 39-47 and the S tips) | [plan] OSM |
| Podium height | 4.8 m + 0.5 m parapet, gravel roof | [seen] N side; [inferred] elsewhere |
| Tower footprint | plan F02-F06 ring: 51.3 x 29.6 m body, x -44.6..6.7, y -20.7..8.9, plus 3 m end bays (x -48.3, 10.3) | [plan] |
| Tower storeys | ground 4.8 m (podium), 5 x 3.9 m (02-06), roof 24.3 m, parapet 0.6 m | [seen] storey count ref1 + hero; heights matched in ref1 cmp |
| Penthouse P1 | plan P1 rings shifted (-12.7, -1.4) m (sheet misplaced, aligned on elevators 712X/724X vs 612X/624X); main block 4.0 m, two housings 2.5 m | [plan] + [inferred] heights |
| E wing pods | four 11 x 10 m boxes at x 14-25 on the OSM bumps, +2.0 m over the podium | [seen] Esri roof; height [inferred] |
| Basement B1/B2 | not modelled, fully below grade on flat ground | [inferred] |

## Faces

- **N (tower)**: cream ribbed precast, small punched windows -> `precast_punched_25` tinted cream [seen].
  Ground: storefront glazing x -27..-3 under a 2 m dark canopy [seen]; brick elsewhere [seen].
- **N (low block x -9..0, y 15..33)**: glazing band on the W faces [seen]; rest brick [inferred].
- **S, E, W (tower)**: same precast pattern as N [inferred].
- **Podium S / W / E walls**: red-brown brick [inferred, colour from the N side and the Esri roof edges];
  SW podium W and S walls get a grey ribbon window [inferred from the ref1 left edge].
- **Roofs**: tower membrane, podium gravel [seen Esri, tones only].
