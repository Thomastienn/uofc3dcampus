# BI reference pack

Biological Sciences, University of Calgary, 507 Campus Drive NW (building 21). Original
completion June 1972 (shell of the upper 3 floors November 1972, final finishing June 1982).
Architect: D.S. Stevens & Partners. Contractor (original): Poole Construction Limited.
Source: https://www.ucalgary.ca/facilities/buildings-grounds/buildings/biological-sciences

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen. **[calgary]** = City of Calgary 3D
Buildings dataset (see `../refs/SOURCES.md`).

Model frame: metres, +X east, +Y north, +Z up, origin = vertex-mean centroid of OSM
way/4973054 (51.0799086, -114.1256809). z = 0 is the floor of level 01 (~1110.8 m a.s.l.).

## Photos

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ../refs/ref1_qyd_aerial.jpg | Commons File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | SW and SE faces plus roof; high oblique from the SSW, ~330 px wide building at original scale | 6 window rows, beige concrete, piers, corner towers, central penthouse |
| ../refs/view_only/vo_ucal_dji0911_full.jpg | UCalgary facilities page hero | UCalgary | view only | NE face frontal, NW face receding, roof; drone from the NE over Campus Drive | pier rhythm, towers, fascia, penthouse, roof pavers |
| ../refs/view_only/vo_ucal_dji0961_full.jpg | UCalgary Biological Sciences "about" page | UCalgary | view only | NE and SE faces from the E, roof close-up | chamfered towers with domes, paired piers, penthouse cladding |
| ../refs/view_only/vo_esri_aerial.jpg | Esri World Imagery | Esri | view only | Roof, vertical | Penthouse square, duct runs, corner tower boxes |

Side-by-sides: `../renders/cmp_ref1_qyd_aerial.jpg` (committed), `../renders/view_only/cmp_vo_dji0911.jpg`
and `cmp_vo_esri.jpg` (not committed). The drone images are stitched panoramas: off-axis widths are
stretched ~1.3x, so they were used for ratios along one vertical line and for layout, not for a
metric camera fit. No free ground-level photo of BI exists online (see SOURCES.md for the search).

## Plans and placement

- `plans/01-05, B1, B2`: one polygon per floor, IoU with OSM 0.91-0.96. Best-fit translation
  plan -> OSM is (-0.75, +0.25) m (IoU 0.963 -> 0.969); the City 3D footprint sits 1.25 m east of
  OSM too. The footprint stays OSM; the only plan-derived feature (penthouse P1) is shifted by
  (-0.75, +0.25) m, which puts its centre within 0.5 m of the Esri roof image [plan, seen].
- `plans/P1`: penthouse 31.0 x 29.6 m square in the middle of the roof [plan, seen].
- Footprint: the OSM ring, a ~77 x 62 m block rotated ~30 deg (long faces NW and SE) with notched
  corners [plan, seen].

## Heights

- [calgary] grade 1106.46 at the S corner, 1111.49 at the N corner (5 m fall to the S);
  highest roof point 1137.80, on the penthouse roof.
- 5 window rows (01-05) on the NE face above grade, 6 (B1 + 01-05) on the SE/SW faces [seen].
- Storey 4.5 m: with B1 floor = S grade (z -4.5) and penthouse roof = the Calgary maximum,
  z = 0 is 1110.8 and the NE-face grade lands at ~ -0.5, matching the drone view [calgary, seen].
  The drone pano alone suggests ~3.7-4 m storeys, but its projection compresses heights against
  widths, so the Calgary heights win.
- Fascia/parapet top 24.5 (top band about one window pitch tall above the floor-05 windows) [seen].
- Pier tops 25.3, about 1 m proud of the parapet [seen]. Stair tower tops 26.5 (roof doors) [seen].
- Penthouse roof 27.0 (4.5 m over the roof) [calgary, seen]; exhaust shaft on its NE wall to 28.0 [seen].

## Faces

NE face (62 m) [seen, drone]
- Beige concrete spandrels with dark recessed strip windows, 5 rows above grade.
- Full-height piers, 2 m wide: single, pair, pair, single between the towers (measured fractions
  0.12, 0.34, 0.41, 0.59, 0.66, 0.88 of the span, made symmetric).
- B1 at or below grade: plain wall in the model.

NW face (77 m) [seen from above only, drone]
- Pier tops at 5 even intervals along the parapet [seen]; storey rows not seen, same as NE
  [inferred]. B1 at grade: plain wall [inferred].

SE face (77 m) [seen, aerial and drone, low detail]
- 6 window rows (B1 exposed). Piers: 5 even intervals as on the NW face [inferred spacing].

SW face (62 m) [seen, aerial, low detail]
- 6 window rows; pier rhythm as on the NE face [inferred from the low-res aerial].

All faces
- Entrances, doors and ground-level detail: not seen (trees) [inferred: none modelled].

Corner stair towers (4) [seen W, N, E in the drone views; S in the aerial]
- Solid beige concrete, ~6.4 m chamfered squares on the OSM corner protrusions, rising ~2 m above
  the parapet; two dome skylights on top (not modelled). The OSM protrusion hull is about twice
  as wide as the photos show, so the hull is no longer used as the tower outline.

Roof
- Grey-tan concrete pavers [seen]. Duct runs and small units not modelled.
- Penthouse: dark olive-brown metal cladding, light grey membrane roof [seen]; exhaust shaft at
  the middle of its NE wall [seen].

## Tiles

- `ribbon_window` x beige tint (0.90, 0.84, 0.78) for floors 01-05 and B1 on the SE/SW walls.
- `cream_precast` x the same tint for B1 on the NE/NW walls, piers, towers, parapet.
- `neutral` x (0.72, 0.70, 0.66) for the roof pavers, x (0.42, 0.40, 0.33) for the penthouse walls.
- `roof_membrane` for the penthouse roof. No missing tile.
