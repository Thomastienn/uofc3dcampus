# OO reference pack

Olympic Oval, University of Calgary (opened 1987, speed-skating venue for the 1988 Winter
Olympics). Architect: Graham McCourt Architects (now GEC Architecture). Main contractor:
W.A. Stephenson Construction. The roof is precast concrete: 28 perimeter beams carry 84 more
beams that form the lattice of the vault (Wikipedia, citing the 1987 PCI Journal article by
Lester and Armitage).

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4976471
(51.0771695, -114.1353252). z = 0 is the ice level (plan level B1), which is at grade on the SW.

## Photos

Committable (free licence), in `../refs/`:

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ref1_vanvalkenburg.jpg | CC BY 2.0 | One face close up, ~40 m, ground (probably the SW face or an end arc) | Precast base, 3-row glazing band, precast fascia, two leaning buttresses, the vault edge above |
| ref2_thivierr.jpg | CC BY-SA 3.0 | SW long face, ~130 m, winter sun from the S | Whole silhouette: low wall, long flat vault crown, curved ends, leaning buttresses. Guess camera, see `../renders/cmp_ref2_thivierr.jpg` |
| ref3_shahroze.jpg | Public domain | Long face, far, across the sports fields | Vault silhouette and its faceted lattice |
| ref4_qyd_aerial.jpg | CC BY 2.5 | Aerial, oblique | Whole vault, faceted white roof, stadium plan |
| ref5_qyd_campus.jpg | CC BY 2.5 | Aerial of the campus, far | Oval in context |

View only (`../refs/view_only/`, gitignored):

| File | Source | Face / viewpoint | Features |
|---|---|---|---|
| vo_gec_aerial.jpg | GEC Architecture project page | Aerial from the E, NE face and annex in front | Diamond-faceted light-grey vault, eave line, NE annex boxes, blue glazing along the NE wall, buttresses in the annex court. See `../renders/view_only/cmp_vo_gec_aerial.jpg` |
| vo_gec_sculpture.jpg | GEC Architecture | NE side, from the red sculpture, ~150 m | Grade on the NE is higher: only the glazing and fascia show above a berm |
| vo_nor_outside.jpg | NOR Design | Long face, ~80 m | Same wall bands and buttresses as ref1 |
| vo_oval_construction1986.jpg | oval.ucalgary.ca | Aerial during construction | Radial roof beams and the perimeter beam ring |
| vo_oval_model.jpg | oval.ucalgary.ca | Architect's model | Lattice vault, annex on the long side |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| SW long face | ref2 (ref1 probably) | vo_nor_outside |
| SE end arc | ref2 (oblique), ref4 | vo_gec_aerial |
| NW end arc | ref4 | none |
| NE face and annex | none | vo_gec_aerial, vo_gec_sculpture |
| Roof | ref3, ref4 | vo_gec_aerial, vo_oval_construction1986 |

Searched: Commons (category and full-text search), Openverse (Flickr and Commons, all
licences: almost all hits are skating shots), GEC Architecture, NOR Design, UCalgary
facilities page and the Oval's history page, and web search.

## Plans (`plans/`)

Source: `data/OO.json` (UCalgary wayfinding plans). Made with `models/_tools/extract_plans.py OO`.

| Level | Area m² | Outline | Note |
|---|---|---|---|
| B1 | 21 372 | ice level, whole hall plus annex | Plan footprint vs OSM IoU 0.925. The outline runs ~15 m outside OSM on the SW straight (rooms 85V-97V): below-grade or bermed space [inferred], not modelled |
| 01 | 1 675 | strip of rooms along the NE wall plus the annex | Interior concourse level, no exterior effect except the annex |
| 02 | 1 723 | same strip plus the annex | |

The floor 01/02 outlines cover only ~10 % of OSM (IoU 0.08-0.10). That is expected: they are mezzanines inside the hall, not a placement error.

## Massing used in `build.py`

- **Footprint [plan + OSM]**: a stadium fitted to the oval part of the OSM ring (vertices 0-8 and 35-54). Axis along the OSM NE straight, bearing ~150 deg. Straight 109.8 m, radius 45.6 m (201 x 91 m overall).
- **Wall [seen ref1, ref2]**: precast base 0-2.8 m, glazing band 2.8-5.6 m (`glass_pale`), precast fascia 5.6-8.2 m. Scale is from the buttress spacing in ref1.
- **NE wall [seen vo_gec_aerial]**: blue glazing band (`glass_blue`) along the NE straight.
- **Vault**: concentric stadium rings, z = 8.2 + 14.5 (1 - (r/R)^2)^0.85, crown 22.7 m. Eave [seen]. Crown height [inferred] from the perspective in ref2 and ref3, +-3 m. The lattice facets are shown only as `roof_membrane` seams running down the slope.
- **Buttresses**: 28 leaning precast slabs, 1.2 m wide, reaching 7.5 m out from the wall. 9 per end arc every 20 deg [plan: basemap spikes]; 5 per straight every 22 m [inferred: the PCI count of 28 perimeter beams, and ref2]. Those that fall in the annex are skipped.
- **NE annex [inferred]**: the OSM part outside the oval (vertices 8-35), light precast (`precast_punched_40`), gravel roof at 8.0 m. The NE grade is higher than the ice level (vo_gec_sculpture), so the true annex height above z = 0 is uncertain. The earth berm is not modelled.
- **NW arc and NE face details [inferred]**: same wall bands as the SW face.
