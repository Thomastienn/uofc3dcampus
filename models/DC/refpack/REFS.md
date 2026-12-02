# DC reference pack

Dining Centre (building 7, 124 University Gate NW), University of Calgary. Built 1965;
architect Alberta Dept. of Public Works, contractor Poole Construction (UCalgary Facilities
page). Interior renovated 2018 as "The Landing". Maclean's calls it "tent-like".

Marks: **[seen]** = visible in a listed photo or the satellite, **[plan]** = from the floor plans,
**[data]** = City of Calgary 3D Buildings, **[inferred]** = deduced, not seen. Model frame:
metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/25603078 (51.0758705, -114.13348).

## Photos and data

Committable: `../refs/ref1_aerial.jpg` (Qyd, CC BY 2.5, crop of File:UofC-Aerial.JPG). Winter
oblique from the S, ~45 deg elevation. Shows the roof, the drum and the S/SW faces (mostly
behind trees). Camera fit rms 14.4 px (11 points: 5 eave corners, 6 drum corners; the picks
date from the first pass and the aerial is ~0.4 m/px, so it is used for the cmp only).

View only (`../refs/view_only/`, `../renders/view_only/`):
- Esri satellite, 120 m box. `renders/view_only/blend_top_sat.jpg` (straight-down render blended
  over it) matches the roof edge, the hip seams, the drum and the wing to about 1 m.
- UCalgary Facilities hero photo of the NW entrance. `renders/view_only/cmp_vo_hero.jpg`.

City of Calgary 3D Buildings, struct 1383020: ground 1107.06 m at (-19, 27) (NW, entrance side)
to 1109.24 m at (34, -15) (E, by the loading wing); rooftop max 1118.85 m at (0, -14) (drum).

Not found: any free ground-level photo, and no non-free photo of the N, NE, E, SE, S or SW
faces. Checked: Commons search and geosearch (350 m), Flickr web search, KartaView (no
imagery within 150 m), UCalgary news, alumni, ancillary and residence pages, the 2026-27
residence viewbook, the UCalgary digital collections (blocked to curl).

## Plans

- F01 outline vs OSM IoU 0.93; the sheet footprint centroid is within 0.4 m of OSM (offset
  (0.34, -0.27) m). The satellite agrees with OSM, so OSM is used and the plan is not
  used for placement.
- F02 is a 452 m2 octagonal mezzanine inside the central drum [plan].
- B1 is a full basement with tunnels N (International House) and S [plan]; below grade, not
  modelled.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint (roof edge) | Irregular octagon: the 8 straight edge lines of the OSM way, intersected. Face apothems 29.6 (NE) to 34.5 m (E), so not regular. IoU 0.987 vs OSM with wing and annexes | [seen] satellite + OSM |
| Perimeter wall | 0.6 m inside the roof edge, z 0-5.6, one tall storey | [seen] hero photo (glazing runs well above the canopy); top height [inferred] |
| Fascia | z 5.6-6.4, light cream, soffit | [seen] aerial (colour); size [inferred] |
| Lower roof | 8 planar hipped panels from the eave (6.4) up to the drum base (8.3); grey membrane, hip seams | [seen] satellite + aerial; slope [inferred] |
| Drum | Regular octagon, circumradius 12.7 m, centre (0.0, 0.9), same 7.5 deg orientation; walls 8.3-11.35, parapet to 11.65 | [seen] satellite (plan); top [data] 1118.85 - datum ~1107.2 (NW grade) = 11.65 m (+-0.8 m: datum assumed); base [inferred]. The coarse aerial fit prefers the drum ~2 m further S (rms 9.7 vs 14.4 px); the 0.12 m/px satellite wins |
| Drum roof units | 4 boxes at the satellite positions, 1 m tall | [seen] satellite; height [inferred] |
| Loading wing | OSM wing on the SE face, flat roof, z 0-4.5 plus 0.4 parapet, dock doors on the E face | [seen] satellite (roof, truck at the dock); walls [inferred] |
| Annexes | Small flat boxes where OSM / City 3D stick out of the octagon lines: E/NE corner, SW/S corner (3.6 m), N vestibule (City 3D only, 3.0 m) | [seen] satellite (plan); heights [inferred] |
| N link stub | 3 m stub N of the NE corner toward the building N of DC (half of the ~6 m link) | [seen] satellite (plan); height [inferred] |
| NW entrance | Glazed vestibule 8.2 x 3.6 m, z 0-2.7, under a 3-gable folded-plate canopy 11 m wide, 4.3 m deep from the wall, eaves 3.0, ridges 3.6, black posts | [seen] hero photo + OSM bump |
| Ground | Slopes ~2.2 m up from NW to E/SE. The model keeps z = 0 at the NW entrance grade; on the E side about 2 m of the wall is below grade | [data] |

## Facades

| Face | Treatment | Mark |
|---|---|---|
| NW (entrance) | Dark glazed bays between white precast piers ~0.6 m wide every ~3.3 m (photo-measured from the door width) | [seen] hero photo |
| W, SW, S | Same | [seen] aerial shows a dark band under a light fascia; detail [inferred] |
| N, NE, E, SE | Same | [inferred] (no photo) |
| Drum walls | Cream precast band, no windows | [seen] aerial (colour); clerestory windows, if any, [inferred] absent |
| Wing, annexes | Board-formed concrete / cream precast | [inferred] |
