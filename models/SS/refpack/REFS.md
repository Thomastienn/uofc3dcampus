# SS (Social Sciences) reference pack

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973042
(51.0791267, -114.1270153). z = 0 = storey 01 floor, taken as ~1108.0 m ASL. Tags: [seen] in a
photo, [plan] from the UCalgary floor plans, [inferred] deduced, not seen.

## Plans and placement

- Storeys 02-13 share one outline: a 23.5 x 56.6 m rectangle, long axis NNW-SSE (azimuth ~150 deg).
  Corners SW (11.0, -28.5), SE (31.5, -17.2), NE (3.7, 32.2), NW (-16.8, 20.8). [plan]
- Storey 01 adds a one-storey podium on the W side (8-10 m deep, NW lobe to x = -28). [plan]
- Storey 14 plan: N room block (14 x 17 m, flush with the N end and E face) and a 4 m strip at the
  S end. [plan]. Modelled: the N block as a mechanical penthouse; the S strip is not modelled.
- B1/B2 basements not modelled (B2 extends E under grade).
- Plan footprint/OSM IoU 0.92 for all floors (centroid offset 0.7 m): no correction applied.
  Floor 14 IoU 0.17 is expected (partial floor).

## Heights

- City 3D Buildings struct 1557072: grade 1106.2 (N end) to 1109.0 (W podium tip); rooftop
  1173.94 m ASL at (-8, 22), inside the N penthouse -> top z = 65.9. [seen, dataset]
- 13 window rows above the podium on the W face (ref1, counted) = storeys 02-14. [seen]
- Storey 01 = 5.0 m, storeys 02-14 = 4.25 m, roof slab 60.25, parapet band to 61.4,
  penthouse top 65.9 (~1 storey above the roof edge, matches ref3). Storey heights are the values
  that make the dataset roof fit, not measured. [inferred]
- Podium roof 5.0 + 0.8 fascia. [seen ref1, height inferred]

## Faces

- W face (WSW): precast grid of cream frames, paired windows per bay [seen ref1, ref2, ref5].
  Storey 01 hidden by the podium. Model: precast_punched_40 x cream per storey.
- E face (ENE): same grid [seen ref3 Esri oblique, KartaView]. Storey 01: concrete plinth +
  precast_punched_60. [seen KartaView, tile choice approximate]
- S end (SSE): 2023 PV wall, dark vertical panel strips over the full height above storey 01
  [seen view-only CBC, UCalgary hero]. Model: curtain_grey per storey. Base: brick with vines
  [seen ref4, 2016]. 
- N end (NNW): metal panels matching the PV wall (2023) [text source; seen only pre-2023 in ref1/ref3
  as plain concrete]. Model: curtain_grey like the S end. [inferred look]
- N penthouse: plain precast box flush with the N end and E face [seen ref3, Esri]. Cladding [inferred].
- Roof: membrane, one mechanical unit near the S end [seen Esri]. Antenna at the SE corner skipped.
- Podium: dark glazing under a concrete fascia with "SCIENCES" sign [seen ref1, ref2].
- Entrances: N end centre and podium W face [plan recesses; doors inferred].

## Open issues

- ref1 shows a narrow solid sliver left of the NW corner that a flush end wall cannot produce from
  the fitted camera; the end walls may project as blades past the long faces. Not modelled.
- Real bays are ~3.8 m with paired windows; the trim tile has 3 m bays.
- ref2 (plaza) not fitted; ref3 camera is hand-placed.
