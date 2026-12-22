# CHG reference pack

Craigie Hall Block G, University of Calgary: the University Theatre (opened 1966, about 500 seats,
proscenium stage without a fly tower). Two storeys plus a small basement (B1). Sources: see
`../refs/SOURCES.md`.

Marks: **[seen]** = in a listed photo or Street View screenshot (date given). **[lidar]** = NRCan
HRDEM 1 m (2020) DSM/DTM. **[sat]** = Esri World Imagery. **[plan]** = UCalgary floor plans in
`plans/`. **[inferred]** = deduced, not seen.

## Frame and footprint

- Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of the CHG plan outlines
  (no OSM ring for the block in `data/osm.json`): 51.0770468, -114.1302109.
- z 0 = 1109.02 m asl = LiDAR datum (1108.62) + 0.4, the N plaza / ground-floor level. Ground by
  side relative to z 0: N +0.3, NE -0.1, E -0.5, S -0.2, W -0.3 [lidar]. Walls start at z -0.7.
- Footprint: floor 01 plan outline (data/layout.json placement) [plan], the 0.5 m notches at the
  N tip and the E/SE corners dropped. OSM way/4976659 "University Theatre" agrees (IoU ~0.88).
- Split by the LiDAR roof steps [lidar]: HALL (auditorium + lobby ring), STAGE (NE part of room 100, 0.5 m
  lower), NARM (N office arm), BACK (backstage 102, E) and LINK (lobby 101Z / 201Y to CHF). Floor 02 of the
  LINK (rooms 203-207) stands 1.9 m further out on the SE side than floor 01 [plan 02][aerial 2026].
- Neighbours / shared walls: the NE faces (N arm and stage, (0.85, 32.3) to (28.4, -15.8)) abut
  TFDL, which was built against them in 2011 (LiDAR shows TFDL's 12 m podium right at the line;
  a 2022 Street View pano inside TFDL's Nickle Galleries shows a finned board-formed concrete wall,
  probably this face) [lidar][seen]. They are modelled as blank walls. The LINK's SW wall,
  (-29.6, -8.7) to (-23.7, -19.4), is the CHF boundary (5 cm gap kept). CHC/CHD/CHE do not touch.

## Massing

| Part | z top (m) | Mark |
|---|---|---|
| HALL roof | 9.7, roof 9.5; fascia 0.65 m, soffit sloping in and down from it | height [lidar]; fascia and soffit [seen Flickr 2008, 2011] |
| STAGE roof | 9.2, overhangs its SE and NW walls by 0.7 m | [lidar 9.6 above datum][aerial 2026][seen 2008] |
| NARM, BACK | parapet top 7.8, roof 7.4 | [lidar 8.2] |
| LINK | parapet top 8.1, roof 7.7; floor 02 underside 3.9 | [lidar 8.4-8.6]; 3.9 [inferred] |

- HALL roof outline [aerial 2026, fitted to four plan corners, residual 0.12 m]: one circular arc, centre
  (1.8, 1.1), R 20.8 m (rms 0.16 m), closed by two straight edges N and E. The walls below it step between
  R 18.2 and 19.5 [plan], so the roof overhangs them by 1.3-2.6 m.

## Faces

| Face | Treatment | Mark |
|---|---|---|
| N arm NW end | smooth board-formed concrete, flat top, one door | [seen] sv_N_door_zoom Jun 2026; flat top also 2011 |
| N arm W | square vertical fins 0.15 m wide and deep at 0.3 m pitch on a smooth base (top 0.55 m above grade) that stands 0.1 m proud | [seen] la_N_fins 2025, sv_N_wall Jun 2026 |
| HALL W, S | the same fins on every stepped facet, up to the soffit | first W facet [seen] 2011 (trees since); the rest [inferred] |
| BACK SW | the same fins | [seen] Flickr 2008 |
| BACK SE end | smooth boards, pale loading door in a pale frame | [seen] Flickr 2008; no newer photo |
| LINK NW | tall dark windows (head 6.65 m) between concrete piers 1.3 m wide, 0.25 m proud | windows [seen] 2011; three piers and their places [plan 01, 02] (2020) |
| LINK SE | blank, floor 02 stands out | outline [plan]; windows unknown, not drawn |
| NE faces | blank, abut TFDL | [lidar][seen interior 2022] |
| Roofs | neutral grey membrane; three pale raised joints on the hall; cowls along the hall E wall, a gooseneck on BACK | [aerial 2026][seen 2008] |

Not modelled: puddle stains, the louvre grille in the base (one short piece seen 2025), the loading dock kerb
and rail (2008; the terrain has the dock), any signage.

## Changes 2026-12-21

| Change | Photo and date |
|---|---|
| Vertical fins on a base instead of smooth concrete | la_N_fins 2025, sv_N_wall Jun 2026, Flickr 2008 and 2011 |
| N door moved from the W face to the NW end wall, now a dark brown pair 1.8 x 2.5 m | sv_N_door_zoom Jun 2026: its edges lie on bearings 78.1 and 79.0 from the pano, 11-13 m from the W corner, at the end of corridor 126Z |
| Smooth round hall roof with overhang, straight N and E edges, separate lower stage roof | City aerial Sep 2026, LiDAR 2020 |
| Lobby windows and piers in the link, link floor 02 overhang | Flickr 2011, floor plans 2020 |
| Invented hatches and fans removed, roof joints and seen vents added, neutral roof colour | City aerial Sep 2026 |
| Loading door pale, floor at dock level | Flickr 2008, LiDAR |

Searched 2026-12-21 without a view of CHG: Look Around at 51.077119,-114.130640, 51.076876,-114.129871 and
51.076790,-114.129960 (they snap to University Court, the TFDL S walk and University Way).

## Cameras

- Committable: ref1 (Qyd aerial, from the SSW, 750 x 475), manual camera loc (-119, -444, 386),
  target (2, 0, 5), 250 mm. The aerial predates TFDL.
- View-only (`../renders/view_only/`): `vo_sv_n_170`, `vo_sv_n_160z` (Street View pano
  CIHM0ogKEICAgICUzMTz1AE, Jul 2019). The pano is listed at (0.9, 45.1) but the views only fit from
  about (-19.3, 36.4, 2.6): placed from the N arm wall-top elevation angle and the bearing of its
  W corner. `vo_la_fins` (Look Around 2025),
  `vo_fl_2011` (8 points, rms 7 px), `vo_fl_2008` (7 points, rms 5 px). `vo_top` against `../refs/view_only/vo_esri.jpg` for the roof.

## Entrances
No OSM `entrance` node lies on the footprint (nearest public-looking ones, (8.3, 46.4) level 1 wheelchair and (-45.8, 9.9), are 15-30 m off and belong to TFDL/CHF; (-14.0, -16.9) and (-18.3, -19.2) are `access=private`). All four doors are modelled with `ak.entrance` (cameras `ent_N`, `ent_S`, `ent_Wlobby`, `ent_SE`):
- `ent_Wlobby`: W lobby face, glazed pair with transom, dark frames. Position and look [inferred] (the plan shows a lobby, no photo shows its door). Likely the public entrance.
- `ent_N` (corridor 126Z, NW end wall): flush solid dark brown pair, no canopy, steps or glazing [seen sv 2026-06]. Check: `renders/view_only/vo_sv_n_door.png`.
- `ent_S` (exit stair 105Y): solid metal pair. Position [plan], look [inferred].
- Still [inferred] (no photo): Wlobby, S.
- `ent_SE`: SE stage-end loading door, 2.8 m wide, pale leaf and frame. [seen 2008 Flickr].
