# SB reference pack

Science B, University of Calgary (tower opened 1971; Chemistry and Physics). 834 Campus Place NW.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from the floor plans in `plans/`.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/539325875
(51.0794614, -114.1293176). z = 0 is the floor of storey 01 (ground).

## Photos

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/ref1_daderot.jpg | CC0 (Daderot) | N long face of the tower, from the NW plaza ~45 m out, eye height | Cream precast with close vertical ribs, narrow windows in pairs in an irregular grid, 5 storeys above a recessed glazed ground storey; lobby glazing + dark canopy x -18..-3 then red-brown brick with the "SCIENCE B" sign further W; low fully glazed block with a grey fascia and stone pier in front of the E half |
| ../refs/view_only/vo_ucalgary_hero.jpg | UCalgary, view only | N long face from the NW lawn, far | Same face: window pairs, red-brown brick at the ground storey, 5 window rows over the ground storey |
| ../refs/view_only/flickr/big_f01.jpg | Flickr 254524627, all rights reserved, view only | N entrance close-up | Same canopy, stone pier and glazing as ref1 |
| ../refs/view_only/vo_st_drone_full.jpg (crop vo_drone_ne_crop.jpg) | UCalgary drone pano, view only | Tower from the ENE, high (~12 deg down), ~400 m | **E face**: no ribs, staggered cream precast panels, sparse narrow slot windows (~6 per row on the 22 m end bay, 2 per row on each 3.8 m recessed corner), 5 rows over the podium; deep plain cap band; N face in shade; roof: grey membrane, light-grey clad penthouse cluster over most of the roof with a long low housing running to ~2 m from the E parapet, 3+ white exhaust stacks; E-wing pods: red-brown brick, gravel roofs |
| ../refs/view_only/esri/*.jpg (z19 tiles) | Esri, view only | Roof, vertical | Tower roof (lean ~9 m W), penthouse blocks, podium gravel roofs; four E-wing pods with chamfered E corners and brick edges at x 11.6-24.8 |

Imagery note: in the Esri image the tower roof sits ~9 m W of the plan/OSM tower (roof lean of an
off-nadir image); ground features match OSM within ~3 m. OSM and the plans were trusted. The drone
roof layout (housing strip near the E parapet, main penthouse W and N of it) agrees with plan P1
shifted by (-12.7, -1.4) m, so the shift is kept.

## Heights (City of Calgary 3D Buildings, struct_id 1557079)

Ground 1105.05 m ASL at the SE tip (model 37.9, -31.7) to 1112.37 m at the tower's W end
(-47.4, -0.4); rooftop max 1139.48 m at (-44.9, 1.2), inside the W end of the main P1 penthouse.
Small structures 25 m N of the building read ground 1110.3-1110.8 m, so the N plaza (storey 01, z = 0)
is taken as ~1110.0 m ASL: the rooftop max is then z ~29.5 = stack tops (roof 24.3 + penthouse 4.0
+ stacks 1.2). Grade falls ~4.8 m to the SE: the podium walls run down to z -3.0 (plinth).
Photo check: in ref1 the parapet line and in the drone view the 5 window rows plus a ~1.2 m cap band
match roof 24.3 + cap 1.2 = 25.5 m (storeys 4.8 + 5 x 3.9).

## Massing

| Item | Value | Mark |
|---|---|---|
| Podium footprint | OSM ring (plan F01 vs OSM IoU 0.844: F01 lacks the N link tab x 3.5-28, y 39-47 and the S tips) | [plan] OSM |
| Podium height | 4.8 m + 0.5 m parapet above the N plaza, gravel roof; plinth to z -3.0 for the SE grade | [seen] N side, roofs Esri; plinth from City LiDAR |
| Tower footprint | plan F02-F06 ring: 51.3 x 29.6 m body, x -44.6..6.7, y -20.7..8.9, plus 3.6 m end bays (x -48.3, 10.3) with 3.8 m recessed corners | [plan] + [seen] E end in drone |
| Tower storeys | ground 4.8 m (podium), 5 x 3.9 m (02-06), roof 24.3 m, cap band 1.2 m (top 25.5) | [seen] ref1, drone; City LiDAR |
| Penthouse P1 | plan P1 rings shifted (-12.7, -1.4) m; main block 4.0 m, housings 2.5 m, light grey cladding | [plan] + [seen] drone (layout, colour, ~1 storey) |
| Exhaust stacks | three 1.2 m boxes to z 29.5 | [seen] drone (count) + City LiDAR (height); positions [inferred] |
| E wing pods | four boxes x 14-25 with chamfered E corners, red-brown brick, +2.0 m over the podium | [seen] Esri, drone; height [inferred] |
| Basement B1/B2 | not modelled separately (plinth only) | [inferred] |

## Faces

- **N (tower)**: cream ribbed precast, narrow paired windows -> `precast_punched_25` tinted cream [seen ref1].
  Closest kit tile; the kit has no ribbed precast with narrow slot windows, so the model reads denser than the photo.
  Ground: storefront glazing x -18..-3 under a 2 m dark canopy [seen]; brick W of it [seen].
- **N (low block x -9..0, y 15..33)**: full-height glazing with a grey fascia on the W faces [seen ref1]; rest brick [inferred].
- **E (tower)**: `cream_precast` (panel joints) tinted tan-cream, slot windows 0.6 x 1.6 m as `glass_black` quads [seen drone].
- **W (tower)**: same as E [inferred, symmetric plan].
- **S (tower)**: same as N [inferred]; no photo of the S face was found.
- **Podium S / W / E walls**: red-brown brick [seen drone for the E wing; S and W inferred];
  SW podium W and S walls get a grey ribbon window [inferred from the ref1 left edge].
- **Roofs**: tower and penthouse grey membrane [seen drone], podium gravel [seen Esri].
