# VSRS reference pack

Veterinary Science Research Station, Faculty of Veterinary Medicine, University of Calgary,
Spy Hill campus (11481 85 St NW). Animal housing and research facility. One storey with a
pitched-roof attic; F02 holds only attic plant rooms and catwalks (the "V" rooms).

Sources: `refs/SOURCES.md`. No committable photo exists, so there is no committed cmp; the
entrance view is compared in `renders/view_only/cmp_vo1_hero.jpg` (not committed).

## Frames and placement

- Model frame: OSM way/307470166 vertex-mean centroid, lat/lon 51.158274, -114.214692.
- F01 outline vs OSM IoU 0.91, plan footprint vs OSM 0.962, centroid offset 0.3 m: placement
  is good, no correction. F02 IoU 0.13 is expected (attic rooms only).
- The building grid is rotated -4.2 deg from model +X (OSM edges); wings are modelled in that
  local grid.

## Massing

| Item | Value | Status |
|---|---|---|
| Footprint | OSM ring (F01 outline agrees) | [plan] |
| Storeys | 1 above ground, no exposed basement (flat rural site) | [seen] entrance; [inferred] other faces |
| Wall top / eave | 4.3 m (entrance door scale 2.3 m) | [seen] |
| West wing roof | gable, ridge E-W at local y -4.8 (over F02 catwalk 202Z), ridge 7.2 m | [seen] aerial for the ridge line; height [inferred] |
| North wing roof | gable, ridge N-S over F02 corridor; the lower part (east wall steps out below y 31) gets its own wider gable | [seen] aerial; height [inferred] |
| East bump (x 17-25, y 8-15) | small cross gable, ridge 5.3 m | [seen] aerial; height [inferred] |
| Rotunda (SE, entrance) | 20-facet low cone, R 13.9 m, apex 6.4 m (aerial shows radial seams and the apex) | [seen] photo + aerial |
| Red monitor | diagonal barn-style box over the wing junction = F02 room 201V (10.4 x 28 m), walls to 9.0 m, gable ridge 11.4 m, NW and SE gable ends | [seen] photo (SE end) + aerial; [plan] footprint |
| South bump (x -35..-28) | flat roof at eave height | [inferred] |

Heights come from one perspective photo: camera ~31 m from the entrance, f 597 px, horizon
at y 304 of 432; the barn was scaled by its 10.4 m plan width.

## Faces

| Face | Content | Status |
|---|---|---|
| Rotunda SE (entrance) | white vertical-panel walls (`neutral`), recessed entry with grey surround and red doors, small canopy lip, square punched windows with grey trim | [seen] |
| Rotunda S/E arcs | white walls, punched windows | [seen] partly (photo edges) |
| West wing S, W, N | white walls, punched 1.2 x 1.2 m windows every ~9 m | [inferred] |
| North wing W, N, E | white walls, punched windows every ~9 m | [inferred] |
| Roofs | grey standing-seam metal (`metal_seam` x 0.63) | [seen] photo edge + aerial |
| Red monitor | red board siding (`neutral` x red), dark grey roof, white vent in the SE gable | [seen] SE end; NW end [inferred] |

## Not modelled

Gable trim and fascia, downspouts, the small ridge vent on the monitor, rooftop vents,
the beige annex NE of the north wing (separate building, not in the OSM way), sheds and
equipment pads on the south side.
