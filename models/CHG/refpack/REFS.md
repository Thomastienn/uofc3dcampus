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
- Split into three volumes by the LiDAR roof steps [lidar]: HALL (auditorium room 100 + W lobby),
  LOW (N office arm rooms 122-127 + stage room 102 and backstage, E), LINK (SW corridor
  101Y/101Z to CHF).
- Neighbours / shared walls: the NE faces (N arm and stage, (0.85, 32.3) to (28.4, -15.8)) abut
  TFDL, which was built against them in 2011 (LiDAR shows TFDL's 12 m podium right at the line;
  a 2022 Street View pano inside TFDL's Nickle Galleries shows a finned board-formed concrete wall,
  probably this face) [lidar][seen]. They are modelled as blank walls. The LINK's SW wall,
  (-29.6, -8.7) to (-23.7, -19.4), is the CHF boundary (5 cm gap kept). CHC/CHD/CHE do not touch.

## Massing

| Part | z top (m) | Mark |
|---|---|---|
| HALL walls | 8.8, then a fascia flaring 0.3-1.3 m out to a smooth arc, top 9.7 | height [lidar 10.1 above datum]; flare [seen vo_sv_n_160z, 2019]; arc [sat] |
| HALL roof | 9.4 inside a 0.3 m upstand, flat grey membrane | [lidar][sat] |
| LOW (N arm + stage) | parapet top 7.8, roof 7.4 | [lidar 8.2] |
| LINK | parapet top 8.1, roof 7.7 | [lidar 8.4-8.6] |

- The W and S hall walls step in and out by about 1.2 m between facets (outer corners at R 19.5,
  inner at R 18.2 about (2.14, 1.28)) [plan]; the roof fascia above them is one smooth arc [sat].
- HALL E edge (line x 12-13) and N edge ((-8.7, 16.2) to (13, -3)) follow the LiDAR 10 m region,
  within ~1 m; the SE corner of the hall is cut at (10.5, -17.25) instead of the LiDAR's ~(12, -19.5)
  to avoid a 30 degree sliver [lidar, simplified].

## Faces

| Face | Treatment | Mark |
|---|---|---|
| N arm NW face (tip to (-13.5, 24)) | blank board-formed concrete, horizontal boards, thin coping, joint line at ~6 m | [seen] Street View Jul 2019 |
| HALL W face (lobby) | stepped board-formed concrete facets, flared fascia on top; one door pair | facets/flare [seen 2019, through trees]; door [inferred] |
| N arm W face | blank, one small flush dark brown door at stair 127Y | door look [seen sv 2026-06]; position [plan]; the photo wall top slopes up to the E and a pale vertical-fluted section lies E of it: not modelled, extent unverified [inferred absent] |
| HALL S face | stepped facets, blank, exit door pair at stair 105Y (E end) | [plan]; S side hidden by trees in every source |
| SE stage end (16.7 m) | blank concrete, overhead loading door 11.6-14.4 m from the W end, 3.6 m tall | [seen 2008 Flickr photo, via the earlier pack] |
| LINK NW / SE faces | blank concrete | [inferred] (trees) |
| NE faces | blank, abut TFDL | [lidar][seen interior 2022] |
| Concrete colour | tan-grey (tint 0.93, 0.91, 0.87) | [seen sv 2026-06, 2019] |
| Roofs | grey membrane; 2 hatches, 3 small exhaust fans on the hall, a vent box on the stage roof, a hatch on the N arm | membrane [sat]; units [inferred] (sat shows only small spots) |

Not modelled: the radial roof seams on the hall (sat), interior-facing details, any signage.

## Cameras

- Committable: ref1 (Qyd aerial, from the SSW, 750 x 475), manual camera loc (-119, -444, 386),
  target (2, 0, 5), 250 mm. The aerial predates TFDL.
- View-only (`../renders/view_only/`): `vo_sv_n_170`, `vo_sv_n_160z` (Street View pano
  CIHM0ogKEICAgICUzMTz1AE, Jul 2019). The pano is listed at (0.9, 45.1) but the views only fit from
  about (-19.3, 36.4, 2.6): placed from the N arm wall-top elevation angle and the bearing of its
  W corner. `vo_top` against `../refs/view_only/vo_esri.jpg` for the roof.

## Entrances
No OSM `entrance` node lies on the footprint (nearest public-looking ones, (8.3, 46.4) level 1 wheelchair and (-45.8, 9.9), are 15-30 m off and belong to TFDL/CHF; (-14.0, -16.9) and (-18.3, -19.2) are `access=private`). All four doors are modelled with `ak.entrance` (cameras `ent_N`, `ent_S`, `ent_Wlobby`, `ent_SE`):
- `ent_Wlobby`: W lobby face, glazed pair with transom, dark frames. Position and look [inferred] (the plan shows a lobby, no photo shows its door). Likely the public entrance.
- `ent_N` (exit stair 127Y): one 0.9 x 2.1 m single-leaf solid dark brown flush door, no canopy, steps, transom or glazing, [seen sv 2026-06, UC Geospatial pano, view-only]; position [plan] (matched to the photo by direction only). Cmp: `renders/cmp_ent_N_before_after.jpg`; view-only check `renders/view_only/cmp_vo_sv_n_door.jpg` (camera `vo_sv_n_door`).
- `ent_S` (exit stair 105Y): solid metal pair. Position [plan], look [inferred].
- Still [inferred] (no photo): Wlobby, S, SE position, N/NE face details, LINK faces, hall W/S facade rhythm, N arm wall-top slope.
- `ent_SE`: SE stage-end loading door, 2.8 x 3.6 m, ribbed dark leaf. [seen 2008 Flickr, via the earlier pack].
