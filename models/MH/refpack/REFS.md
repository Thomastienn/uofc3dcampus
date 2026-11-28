# MH reference pack

MacEwan Hall, University of Calgary (building 10, 424 Collegiate Blvd NW). First phase completed
September 1967 (architect Stevenson Raines Barret et al., contractor Foundation Company of Canada).
The third phase (2002, Gibbs Gage Architects, contractor CANA) extended it to the east with the
MacEwan Hall concert hall (about 900 m2 column-free hall) and the conference and event centre.
MacEwan Student Centre (MSC, 1987) is a separate building to the WSW and is modelled in `models/MSC`.

Marks used below: **[seen]** = visible in a listed photo or the aerial. **[plan]** = read from the
floor plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/521659157
(51.0786424, -114.1303086). z = 0 is the floor of storey 01.

## Photos

Committable (free licence), in `../refs/`:

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ../refs/ref1_daderot.jpg | https://commons.wikimedia.org/wiki/File:MacEwan_Hall_-_University_of_Calgary_-_DSC00132.JPG | Daderot | CC0 | E face of the 2002 hall wing; from the E lawn, ~65 m, looking W | Split-face light grey block walls ~8 m, recessed centre wall between two tall block piers, glazed diagonal returns, grey standing-seam metal hall box behind |

View only (`../refs/view_only/`, gitignored). Look and measure only, never commit or bake.

| File | Source | Author | Licence | Use |
|---|---|---|---|---|
| vo_esri_aerial.jpg | Esri World Imagery tiles z19 around the centroid | Esri and its providers | All rights reserved | Roof layout: hall box outline, sawtooth perimeter, green hipped atrium roof, two metal skylight roofs, SW block with a darker strip |
| vo_uc_mh_hero.jpg | https://ucalgary.ca/facilities/buildings-grounds/buildings/macewan-hall (hero image) | University of Calgary | All rights reserved | Low glazed blocks with dark roof fascias and grey block on the N side seen across the lawn; which part of MH is not certain |
| vo_uc_msc_hero.jpg | https://ucalgary.ca/facilities/buildings-grounds/buildings/macewan-student-centre (hero image) | University of Calgary | All rights reserved | Glass drum and cream tower on the striped plaza. Probably MSC or the MH/MSC link, not modelled |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| E (hall wing) | 1 (ref1) | 0 |
| N | 0 | 1 (uc_mh_hero, uncertain) |
| S | 0 | 0 (aerial only) |
| W / SW block | 0 | 0 (aerial only) |
| Roof | 0 | 1 (aerial) |

Searched: Commons (full-text search, Category:University of Calgary, Category:Buildings of the
University of Calgary, Category:MacEwan Conference & Event Centre), Flickr search (all licences;
results were concerts or MSC, all rights reserved), UCalgary facilities pages, SU history page,
CANA project pages (interior only), architectuul. Openverse returned HTTP 429 throughout.
Commons has only one free exterior photo of MH.

## Plans (`plans/`)

Floors B1, 01, 02, 03, 04 (extract_plans.py, storey guess 4 m). Plan footprint vs OSM IoU 0.894.

- 01: matches OSM except an extra wedge NE of the hall (x 15..57, y 40..60, outside OSM; probably a
  covered walk or a link toward the building to the NE) and the SE appendage, which sits ~5 m W and
  ~3 m N of the OSM one. OSM is used for the footprint.
- 02: west and central part only, east edge at x ~ 5 (plus the angled NE part to x 12).
  Overhangs OSM by ~330 m2 at the NW tooth (x -40..-27, y 8..20). The aerial agrees with OSM there.
- 03: SW block plus central part (x -77..5).
- 04: one 31 x 31 m square on the SW block, rotated ~30 deg. Low outline IoU vs OSM is expected
  (only this square). It matches the large square roof in the aerial.

## Massing

| Part | Item | Mark |
|---|---|---|
| West of x = 5 | Storey 01 on the OSM footprint, 0..4.5 m | [plan] footprint, [inferred] height |
| | Storey 02 on the 02 outline, 4.5..9 m | [plan] outline, [inferred] height |
| | Storey 03 on the 03 outline, 9..13.5 m, parapet | [plan] outline, [inferred] height |
| | Storey 04 box on the SW block, 13.5..18 m, parapet to 18.6 m | [plan] outline, [seen aerial] square roof, [inferred] height |
| | Green hipped roof over the central atrium, 13 m square, 4 m rise | [seen aerial] plan shape, [inferred] rise and level |
| | Two metal skylight roofs (x -20..-3.4, y 9.8..15.8; x -7..1, y -7..8.8), 1 m | [seen aerial] |
| East of x = 5 (2002 hall wing) | Block lobby walls on the OSM footprint 0..8 m, flat roof | [seen] ref1 (E face), [inferred] N and S faces use the same rule |
| | Glazed sawtooth returns (edges 3..6 m long), block on the other edges | [seen] E face, [inferred] N and S sawtooth |
| | Hall box x 7..49, y -6.2..20.6, chamfered E corners, 8..15 m, standing-seam metal | [seen] aerial outline and ref1 height (~15 m from the block height ratio) |
| | Two tall block piers at the E recess, 15.5 m and 11.5 m | [seen] ref1 |

## Materials

| Item | Tile | Mark |
|---|---|---|
| West storeys 02-04 | precast_punched_25, cream tint | [inferred] (no photo of the 1967 block) |
| West storey 01 | ribbon_window, cream tint | [inferred] |
| Parapets | dark_band outer, grey_mid cap | [inferred] |
| Hall wing block walls and piers | cream_precast, grey tint (stands in for split-face block) | [seen] ref1 |
| Glazed returns | curtain_clear | [seen] ref1 |
| Hall box | metal_seam, blue-grey tint | [seen] ref1 |
| Atrium roof | metal_light, green tint | [seen aerial] |
| Roofs | roof_gravel (west), roof_membrane (hall wing) | [seen aerial] |

Missing trim tile: split-face concrete block (faked with tinted cream_precast); no green metal
roof swatch (tinted metal_light).

## Camera

ref1 is placed by hand (loc (110, 6, 1.5), target (45, 6, 13), 35 mm), not fitted: the only
reliable points are on the hall wing whose heights were being estimated. Horizontal positions of the
piers, recess wall and hall box match the photo to ~10 px; the block wall reads ~10% tall.
