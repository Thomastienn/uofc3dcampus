# ST reference pack

Science Theatres, University of Calgary (completed September 1970, per the UCalgary facilities
page). Lecture-theatre building at 618 Campus Place NW, between Mathematical Sciences (NW),
Biological Sciences (NE), Science A (SW) and Social Sciences (S). Architect McMillan Long &
Associates, contractor Cana Construction (UCalgary facilities page, via web search).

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
| vo_drone_full.jpg | Same drone image, full 5492 x 3462 original (`/sites/default/files/2020-06/DJI_0866-Pano (1) Science Theatres.jpg`) | University of Calgary | All rights reserved | As above | Used for the cmp: crop 1900x800+1700+2450 shows two separate theatre lobes with low-slope faceted roofs rising W, curved concrete upstands, a podium/terrace E and S of the lobes, a small hip-roofed S box, flat N wing |
| vo_esri_sat.jpg | Esri World Imagery export, 160 x 160 m around the centroid, north up | Esri and partners | Proprietary (view only) | Vertical | Roof zones, skylights, shadow of the theatre block on the W roof; SS tower leans over the S edge |

Height data (not a photo): City of Calgary Open Data "3D Buildings - Citywide" (cchr-krqg,
Open Government Licence - City of Calgary), struct 1557075 = ST: ground 1105.27 m ASL at about
(-63, -5) (W face) to 1110.74 m at about (-20, 29) (N edge, toward MS); rooftop max 1120.83 m at
about (-5, 10) (N lobe, by the skylight). 3TM coordinates converted to the model frame by hand.

Searched (second pass): KartaView (13 photos within 150 m, 87 within 260 m; the 4 facing ST
show only roads and trees: kv_*.jpg), Commons geosearch 500 m (32 files; the CC0/CC BY-SA ones
near ST show Social Sciences, a bridge and other buildings, not ST: c_*.jpg), Flickr search
pages (interiors only), Bing images (blocked), UCalgary hero images of BI, SS, SB (ST not
visible: vo_bi_drone, vo_ss_hero, vo_sb_hero), many web searches. ST is enclosed by MS, BI, SA
and SS and screened by trees; no ground-level exterior photo was found under any licence.

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| N | 0 | 0 (roof edge in satellite; N wing roof in drone) |
| E | 0 | 1 (drone, oblique from above, cmp in `../renders/view_only/cmp_vo_drone.jpg`) |
| S | 0 | 0 (S box roof in drone) |
| W | 0 | 0 |
| Roof | 0 | 2 (drone, satellite) + City 3D max height |

## Plans (`plans/`)

Source: `data/ST.json` (UCalgary wayfinding PDF), floors 01 and B1. `extract_plans.py`:
01 outline/OSM IoU 0.91, plan footprint/OSM IoU 0.893, centroid offset (1.56, -1.97) m.
The plan outline adds corridor 103Z (about 45 m long, 4-5 m wide) running ENE to Biological
Sciences, and a SW bulge toward Science A. The satellite shows no roof on the corridor line
(trees and paths), so it is a tunnel or below grade [inferred] and is not modelled. The
footprint uses the OSM ring.

| Level | Area m² | z (m) |
|---|---|---|
| 01 | 5587 | 0.0 (about 1106.5 m ASL [inferred] from the E/W grade) to 6.0 (low ring) / 10.5-13.6 (theatres) |
| B1 | 5015 | -4.0 to 0.0, not modelled |

## Massing (model)

| Part | Outline | Height (z, m) | Mark |
|---|---|---|---|
| W low block | OSM ring W of the line (-17, 28.7) to (-4, -22.2) | roof 6.0, parapet 6.6 | footprint [plan]/OSM; height [inferred] from the satellite shadow of the lobes (4-6 m) and the drone step (about one storey below the lobe edge) |
| Podium | theatre part of the OSM ring | 6.0 / 6.6 | [seen] drone (terrace E and S of the lobes); height [inferred] = W block |
| N and S theatre lobes | theatre ring, edges < 3 m dropped, inset 4 m except the W edge, split at y = 6 | walls to 10.5, upstand 11.1, faceted roof rising W to 13.6 | two lobes, faceted roofs, curved upstands [seen] drone + satellite; edge height [seen] drone (about 4.5 m of wall above the terrace); seam y and lobe outlines simplified |
| N wing (x -11..12, y 28..47) | OSM | 6.0 / 6.6 | flat roof [seen] satellite + drone, height [inferred] |
| S box (x -2..19, y -33..-19) | OSM | eaves 6.0, hip to 7.5 | hipped low roof [seen] drone, heights [inferred] |
| Skylight box | 5.5 x 8 m at (-9, 16) on the N lobe | top 14.3 | [seen] drone, satellite; top = City 3D max 1120.83 m ASL |
| Pyramid skylight | 5.2 m at (-52, 4) on the W roof | +2.0 | [seen] satellite, drone |
| Entrances (storefront) | N wing N face, W block W face, podium E face | 3.6 | [inferred] |

Ground: about 1105.3 m (W) to 1106.8 m (E, S) and 1110.7 m at the N edge (City 3D). The model
keeps z = 0 flat; the N side sits about 4 m into rising ground [inferred] (not modelled).

Simplifications: walls are windowless board-formed beige concrete [inferred] from the drone
(wall colour) and the building type; no wall of ST is seen at ground level. The second pyramid
skylight in the drone (behind, near MS) could not be placed and is not modelled. Roofs use the
`cream` swatch tinted tan instead of `roof_gravel`, which streaks when stretched.
