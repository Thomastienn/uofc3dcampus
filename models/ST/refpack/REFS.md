# ST reference pack

Science Theatres, University of Calgary (completed September 1970, per the UCalgary facilities
page). Lecture-theatre building at 618 Campus Place NW, between Mathematical Sciences (NW),
Biological Sciences (NE), Science A (SW) and Social Sciences (S). Architect not found.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4976776
(51.0796186, -114.1269431). z = 0 is the floor of storey 01.

## Photos

Committable: **none**. See `../refs/SOURCES.md` (the two Commons photos are interiors).

View only (`../refs/view_only/`, gitignored):

| File | Source | Author | Licence | Viewpoint | Features |
|---|---|---|---|---|---|
| vo_ucalgary_drone.jpg | https://www.ucalgary.ca/facilities/buildings-grounds/buildings/science-theatres (hero image DJI_0866-Pano) | University of Calgary | All rights reserved | Drone, from E, ~100 m up, looking W | Tan roofs of the theatre block with ridge lines and curved concrete upstands, flat skylight box, lower flat roof to the W with pyramid skylights, beige concrete walls, SS tower at left, MS at right |
| vo_esri_sat.jpg | Esri World Imagery export, 160 x 160 m around the centroid, north up | Esri and partners | Proprietary (view only) | Vertical | Roof zones, skylights, shadow of the theatre block on the W roof; SS tower leans over the S edge |

Searched: Commons (full-text, geosearch 250 m, Category:University of Calgary and its building
subcategory), Openverse (HTTP 429, blocked), Flickr search page (only interior / people shots,
all rights reserved), UCalgary facilities and news pages, web search. No ground-level exterior
photo was found under any licence.

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| N | 0 | 0 (roof edge in satellite) |
| E | 0 | 1 (drone, oblique from above) |
| S | 0 | 0 |
| W | 0 | 0 |
| Roof | 0 | 2 (drone, satellite) |

## Plans (`plans/`)

Source: `data/ST.json` (UCalgary wayfinding PDF), floors 01 and B1. `extract_plans.py`:
01 outline/OSM IoU 0.91, plan footprint/OSM IoU 0.893, centroid offset (1.56, -1.97) m.
The plan outline adds corridor 103Z (about 45 m long, 4-5 m wide) running ENE to Biological
Sciences, and a SW bulge toward Science A. The satellite shows no roof on the corridor line
(trees and paths), so it is a tunnel or below grade [inferred] and is not modelled. The
footprint uses the OSM ring.

| Level | Area m² | z (m) |
|---|---|---|
| 01 | 5587 | 0.0 to 4.5 (low ring) / 9.0 (theatres) [inferred] |
| B1 | 5015 | -4.0 to 0.0, not modelled |

## Massing (model)

| Part | Outline | Height | Mark |
|---|---|---|---|
| W low block | OSM ring W of the line (-17, 28.7) to (-4, -22.2) | roof 4.5, parapet 5.1 | footprint [plan]/OSM, height [inferred] |
| Theatre block | OSM ring E of that line, without N wing and S box | roof 9.0, parapet 9.6 | W edge [seen] (satellite shadow line), height [inferred] (shadow width ~8 m, drone step) |
| N wing (x -11..12, y 28..47) | OSM | 4.5 / 5.1 | flat light roof [seen] satellite, height [inferred] |
| S box (x -2..19, y -33..-19) | OSM | 4.5 / 5.1 | flat roof [seen] satellite (partly hidden by the SS tower lean), height [inferred] |
| Skylight box | 5.5 x 8 m at (-9, 16) on the theatre roof | +0.8 | [seen] drone, satellite |
| Pyramid skylight | 5.2 m at (-52, 4) on the W roof | +2.0 | [seen] satellite, drone |
| Entrances (storefront) | N wing N face, W block W face, theatre block E face | 3.6 | [inferred] |

Simplifications: the theatre roofs are low-slope faceted planes with curved concrete upstands
[seen] drone; the model uses one flat roof at 9.0 m. Walls are windowless board-formed
beige concrete [inferred] from the drone (wall colour) and the building type (lecture halls).
Roofs use the `cream` swatch tinted tan instead of `roof_gravel`, which streaks when stretched
over a 50 m polygon.
