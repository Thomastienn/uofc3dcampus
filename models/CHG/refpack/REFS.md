# CHG reference pack

Craigie Hall Block G, University of Calgary: the University Theatre (opened 1966, about 500 seats,
proscenium stage without a fly tower). Two storeys plus a small basement (B1). Sources: see
`../refs/SOURCES.md`.

Marks: **[seen]** = visible in a listed photo or the Esri roof image. **[plan]** = read from the
floor plans in `plans/`. **[inferred]** = deduced, not seen.

## Frame and footprint

- Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of the CHG plan outlines
  (no OSM ring for the block in `data/osm.json`): 51.0770468, -114.1302109.
- Footprint: floor 01 plan outline as placed by `data/layout.json` [plan]. OSM way/4976659
  "University Theatre" agrees (IoU about 0.88). The differences: OSM draws the W face as one smooth
  curve and leaves out the SW link to CHF; the plan has a stepped W face. Esri imagery agrees on
  the W curve (x about -14.5) [seen]. Its NE roof edge looks 4-7 m further E, which is roof lean in
  the image. No plan sheet offset was applied.
- The SW link corridor (rooms 101Y/101Z, two storeys) is in the CHG plans, so it is modelled up to
  the CHF outline. It stops 5 cm short of the CHF floor 01/02 outlines. Only 0.3 m2 was removed.
  CHF B1 overlaps under ground and was ignored.
- Other siblings: CHC, CHD and CHE do not touch CHG (OSM "Craigie Hall" way/4973053 is 0.24 m
  away at the S). RT and its link (way/35961860) are 29 m away. TFDL is across the plaza to the NE.

## Massing

| Part | Footprint | z (m) | Mark |
|---|---|---|---|
| Base: lobby, N office arm, W link | whole outline | -0.8 to 8.0 | 2 storeys [plan], OSM levels=2 |
| Auditorium | plan outline inside a 19.5 m circle about (6, 0), W of the stage line | 8.0 to 9.5 | semicircular roof [seen Esri, ref1]; height [inferred] |
| Stage + backstage box | NE of the line (-2, 24) to (10, -20) | 8.0 to 11.0 | taller box at SE [seen 2008 photo]; NE parapet line [seen Esri]; full extent to the N tip [inferred] |

- Heights: City 3D gives 1120.87 m at the SE corner, about 11.9 m above z 0 (the floor is taken
  at 1109.0 m, the N plaza level). OSM gives height=11.5. In the 2008 photo the SE face looks
  about 10-11 m tall: compare its width and its loading door. The box is set to 11.0 m.
- Ground falls about 1 m to the SE (1109.30 to 1108.27 m). The walls start at z -0.8, so no
  basement storey is exposed.

## Faces

| Face | Treatment | Mark |
|---|---|---|
| SE (stage end, 16.7 m) | board-formed grey-green concrete, no windows, loading door near the E end (u 11.6-14.4 m, 3.6 m tall) | [seen] vo_flickr_2400495490 |
| NE (TFDL plaza) | blank grey concrete | [seen] Esri edge; vo_flickr_5858426605 probably [inferred] |
| W curved lobby face | concrete with one storefront entrance on the segment (-15.0, 7.4) to (-17.3, 2.2) | [inferred] |
| N office arm (rooms 122-125, 222A-C) | precast_punched_25 windows on both storeys | [inferred] |
| S face, SW link | blank concrete | [inferred] |
| Roofs | grey membrane, dark band at each roof edge | [seen] Esri |

Not modelled: the sloped fascias on the low roofs and the rooftop units (2008 photo).

## Cameras

Committable: ref1 (Qyd aerial, from the SSW, 750 x 475). The crop is too blurry to pick points,
so it uses a manual camera: loc (-119, -444, 386), target (2, 0, 5), 250 mm. View-only cmps go in
`../renders/view_only/`: the dbo789 2008 photo (manual camera in the CHD tower) and the Esri
vertical view.
