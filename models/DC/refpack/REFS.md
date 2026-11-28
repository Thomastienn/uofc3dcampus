# DC reference pack

Dining Centre (building 7, 124 University Gate NW), University of Calgary. Built 1965;
architect Alberta Dept. of Public Works, contractor Poole Construction (UCalgary Facilities
page). Interior renovated 2018 as "The Landing". Maclean's calls it "tent-like".

Marks: **[seen]** = visible in a listed photo, **[plan]** = from the floor plans,
**[inferred]** = deduced, not seen. Model frame: metres, +X east, +Y north, origin = vertex-mean
centroid of OSM way/25603078 (51.0758705, -114.13348).

## Photos

Committable: `../refs/ref1_aerial.jpg` (Qyd, CC BY 2.5, crop of File:UofC-Aerial.JPG). Winter
oblique from the S, ~45 deg elevation. Shows the roof, the drum and the S/SW faces (mostly
behind trees). Camera fit rms 8.6 px (11 points: 5 eave corners, 6 drum corners).

View only (`../refs/view_only/`): Esri satellite (roof), UCalgary Facilities hero photo
(entrance), interior photos. See `../refs/SOURCES.md`.

Not found: any free ground-level photo. Commons (UCalgary categories, Daderot set, Grizzwald,
Qyd uploads), Flickr web search and UCalgary pages were checked.

## Plans

- F01 outline vs OSM IoU 0.84; the sheet sits ~3.3 m south of OSM (centroid offset
  (-0.15, -3.26) m). The satellite agrees with OSM, so OSM is trusted and the plan is not
  used for placement.
- F02 is a 452 m2 octagonal mezzanine inside the central drum [plan]. Its sheet is a separate
  small page, placed ~4 m E of the satellite drum; only its size and shape are used.
- B1 is a full basement with tunnels N (International House) and S [plan]; below grade, not
  modelled [inferred: no exposed basement seen].

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | Regular octagon, centre (-0.5, -3.5), circumradius 35 m, first corner at 7.5 deg; IoU 0.925 vs the OSM ring without the wing | [seen] satellite + OSM |
| Perimeter wall | z 0-5.6, one tall storey | [seen] hero photo (glazing runs well above the 3 m canopy); height [inferred] |
| Fascia | z 5.6-6.4, light cream, 0.6 m overhang with soffit | [seen] aerial (colour), size [inferred] |
| Lower roof | 8 planar hipped panels from the eave (z 6.4) up to the drum base (z 8.0); hip seams | [seen] satellite + aerial; slope [inferred] |
| Drum | Regular octagon, circumradius 15.2 m, centre (1.7, -1.0) (offset NE of the main centre), walls z 8.0-10.0, parapet 0.3, flat roof, 3 small units | [seen] satellite + aerial; heights [inferred], fit to aerial |
| Loading wing | OSM wing on the SE face, flat roof, z 0-4.5 plus 0.4 parapet, dock door on the E face | [seen] satellite (roof); walls and door [inferred] |
| Entrance | Canopy on the NW face (OSM bump), 11.5 m wide, 3.3 m deep, z 3.0-3.5, three posts, storefront below | [seen] hero photo; location on the NW face [inferred] from the OSM bump and the drop-off loop |

## Facades

| Face | Treatment | Mark |
|---|---|---|
| All 8 perimeter faces | Dark glass (`curtain_clear` x 0.5) between white precast piers every ~3.35 m | [seen] hero photo for the entrance face; same on the other faces [inferred], aerial shows a dark band under the fascia on the S/SW faces |
| N, NE, E, SE faces | Same as above | [inferred] (no photo) |
| Drum walls | Cream precast band, no windows | [seen] aerial (colour); clerestory windows, if any, [inferred] absent |
| Wing | Grey board-formed concrete | [inferred] |
