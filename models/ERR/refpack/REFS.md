# ERR reference pack

Energy Resources Research Building (ERRB), 3512 33 St NW, University Research Park (now
University Innovation Quarter), University of Calgary. Part of the UIQ portfolio with URC,
LSIH, ARCB and MEB (Williams Engineering condition assessment; the building has elevators).

Marks: **[seen]** = visible in a listed photo (here only view-only ones). **[plan]** = read from
`plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/23647426
(51.0838109, -114.133557). z = 0 = ground floor.

## Photos

No committable photo exists (see `../refs/SOURCES.md` for what was searched).

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/view_only/vo_kartaview_242940107.jpg | unverified, view only | N wing W face, raking, from 33 St NW at about (-42, -10), heading ~9 deg, ~40-65 m | Red-brown brick, full-height dark slot windows each with a cream precast fin, roughly every 4 m, beige fascia band; top about 5 m above eye, so ~7 m total. Blue glass behind at left is a building further N (not ERR) |
| ../refs/view_only/vo_esri_z19.jpg | Esri, view only | Roof, nadir, ~0.19 m/px | Light grey roofs; N wing casts a ~66 px (12.4 m) WNW shadow, W block ~28 px; roof plant on the E block; no step seen between N wing and central block |
| ../refs/view_only/vo_esri_z17.jpg | Esri, view only | Context | 33 St NW 47 m W of the building, parking SE, URC to the NW |

Coverage per face: N wing W face 1 (view only, partly behind trees). All other faces 0.
Roof: satellite only.

## Plans and placement

- Only floor 01 exists in `data/`. Its outline covers the N wing, the W block (room 121) and a
  link strip, not the central, E and S blocks, so outline/OSM IoU is 0.453. The sheet
  footprint matches OSM (IoU 0.989, centroid offset 0.04 m), so the placement is fine. The
  footprint is OSM.

## Massing

| Part | Ring (model frame) | Height | Source |
|---|---|---|---|
| N wing | x -12..9.3, y 10..55.5 | brick to 6.0 m, fascia to 7.0 m, 2 storeys | [seen] height and facade (view only); storey count [inferred] |
| N entrance bump | x -3..0.2, y 55.4..58.5 | 4.5 m, storefront on N face | [plan] bump; storefront [inferred] |
| Core: central, E and S blocks | rest of the OSM ring minus W block | same as N wing (7.0 m) | [inferred]; Esri shows no step at the N wing junction |
| E block roof plant | two boxes about (14.5, -5.3) 3.4 x 9.4 and (21.7, -9.5) 6.6 x 6.6 | +2.4 / +2.8 m, louvres | [seen] Esri; heights [inferred] |
| W block (room 121) | x -19.5..-5, y -5.1..6.9 | 4.0 m + 0.8 m fascia, 1 storey | [plan] outline; height [inferred] from its shorter Esri shadow (~0.45 x N wing) |

The Esri shadow ratio N wing : URC (18.8 m) came out near 1 : 1, which conflicts with the
KartaView frame; the frame is the more direct evidence, so the N wing is ~7 m [inferred
height uncertainty about +-2 m].

## Facades

- N wing W face: brick_red, slot windows (curtain_grey 0.8 m) with a cream fin, 4 m bay,
  beige fascia (cream_precast x (0.95, 0.9, 0.8)) [seen view only].
- All other faces of the N wing, core and W block: same treatment [inferred].
- N entrance storefront [inferred]. Loading doors, other entrances: not modelled (unknown).
- Roofs: roof_membrane [seen Esri, light grey].
