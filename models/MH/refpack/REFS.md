# MH reference pack

MacEwan Hall, University of Calgary (building 10, 424 Collegiate Blvd NW). First phase completed
September 1967 (architect Stevenson Raines Barret et al., contractor Foundation Company of Canada).
The third phase (2002, Gibbs Gage Architects, contractor CANA) extended it to the east with the
MacEwan Hall concert hall (about 900 m2 column-free hall) and the conference and event centre.
MacEwan Student Centre (MSC, 1987) is a separate building to the WSW and is modelled in `models/MSC`.

Marks used below: **[seen]** = visible in a listed photo or the aerial. **[plan]** = read from the
floor plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/521659157
(51.0786424, -114.1303086). z = 0 is the floor of storey 01 = MSC F1 floor, 1111.94 m ASL.

## Photos

Committable (free licence), in `../refs/`:

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ../refs/ref1_daderot.jpg | https://commons.wikimedia.org/wiki/File:MacEwan_Hall_-_University_of_Calgary_-_DSC00132.JPG | Daderot | CC0 | E face of the 2002 hall wing; from the E lawn, ~65 m, looking W | Split-face light grey block walls ~8 m, recessed centre wall between two tall block piers, glazed diagonal returns, grey standing-seam metal hall box behind |

View only (`../refs/view_only/`, gitignored). Look and measure only, never commit or bake.

| File | Source | Author | Licence | Use |
|---|---|---|---|---|
| vo_esri.jpg | Esri World Imagery export, imageSR 3857, 150 x 120 m around the centroid, 8 px/m | Esri and its providers | All rights reserved | Roof layout: hall box outline, sawtooth perimeter, green hipped atrium roof with a central lantern, two metal skylight roofs, ballroom square on the SW block (shadow on its W side = highest roof there). Overlay with OSM: renders/view_only/esri_osm.jpg, esri_sw.jpg |
| vo_cana_5.png | https://cana.ca/project-details/University-of-Calgary-MacEwan-Hall-Expansion-and-Renovation (galleries/5.png) | CANA | All rights reserved | **S face of the 2002 hall wing** from the S, winter: split-face tan block walls of mixed height, tall piers with sloped tops, glazed returns, dark metal hall box with a sloped standing-seam edge; at left the 1967 block with a cream fascia over ribbon windows. Hand camera `vo_cana5`, cmp renders/view_only/cmp_vo_cana5.jpg (not fitted) |
| vo_arch.jpg | https://architectuul.com/architecture/macewan-hall (main image) | unknown (archival) | All rights reserved | 1967 MacEwan Hall from the air: two storeys, recessed glazed ground storey, deep cream precast fascia with ribbon windows, taller dark ballroom box behind |
| fl/1383292205.jpg | Flickr search thumbnail (photo 1383292205) | Flickr user | All rights reserved | Split-face block wall of the hall wing with stepped tops (which face is not certain) |
| vo_uc_hero.jpg | https://ucalgary.ca/facilities/buildings-grounds/buildings/macewan-hall (hero) | University of Calgary | All rights reserved | Low block on the right, TFDL behind; not usable for massing |
| vo_msc_cana_aerial.jpg | copy of models/MSC/refs/view_only/vo_cana_7-0004.jpg | CANA | All rights reserved | c. 1987 aerial of MSC; MH only at the edge |
| other files (fl/*, c/*, vo_mc_campus, vo_swann*, c_mall) | Flickr search thumbnails, Commons uploads by Jgcab (CC BY-SA 4.0), macewancentre.com, UCalgary news | various | various | Checked: concerts, interiors, MSC, other buildings. None show MH |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| E (hall wing) | 1 (ref1) | 0 |
| S (hall wing) | 0 | 1 (vo_cana_5) |
| S / W (1967 block) | 0 | 2 (vo_cana_5 edge, vo_arch historic) |
| N, NW | 0 | 0 (aerial only) |
| Roof | 0 | 1 (Esri) |

Searched: Commons (search, Category:University of Calgary, Daderot's UofC set DSC00129-00189, Jgcab's
uploads), Flickr search pages (HTML only, no API), KartaView API (no photos within 400 m), UCalgary
facilities, news and history pages, SU and macewancentre.com pages, CANA, architectuul, visitcalgary.
UCalgary Digital Collections returns HTTP 403. Commons still has only one free exterior photo of MH.

Height data (not a photo): City of Calgary Open Data "3D Buildings - Citywide" (cchr-krqg), struct_id
1557088 (one structure for all of MH). Ground 1109.22 m ASL at the SW corner (-41, -50) to 1112.94 m
on the N side (-15, 30); rooftop max 1125.47 m at (-18.5, -1.6), on the atrium lantern. Datum: storey 01
= MSC F1 = 1111.94 m ASL (MSC SE entrance grade, struct 1557090; models/MSC uses the same z = 0). MH 01
and MSC 01 are one floor: in the UCalgary plans the 01 corridors (MH 134Z, MSC 148Z/193Z) meet at the
junction and a shared stair sits there on both 01 plans; MH's N grade (1112.94) is then 1 m above the
floor, and the SW junction grade (1109.22, the same City point for both buildings) is MSC's exposed
lower level. The earlier ~1110.0 datum put the N grade 2.9 m above storey 01. Highest point z = 13.5.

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

Levels: storey 01 at 0, 02 at 4.5, 03 at 8.9 (= MSC F2/F3, joined floors), 03 roof 12.0, parapet to
12.6 [inferred from MSC + LiDAR]. Earlier passes: 18.6 m top (4.5 m storeys), then 02/03 at 4.5/8.7 and a
15.4 m top on the old ~1110.0 datum. Hall wing heights were scaled by 13.5 / 15.4 to keep the ref1 ratios.

| Part | Item | Mark |
|---|---|---|
| West of x = 5 | Storey 01 on the OSM footprint, 0..4.5 m, kept 5 cm off MSC | [plan] footprint, [LiDAR/MSC] level |
| | Storey 02 on the 02 outline, 4.5..8.9 m, clipped 5 cm off MSC (the plan overlaps MSC by 235 m2) | [plan] outline, [LiDAR/MSC] level |
| | Storey 03 on the 03 outline, 8.9..12.0 m, parapet to 12.6 | [plan] outline, [inferred] height |
| | Ballroom box (plan 04 square), 12.0..12.9 m, parapet to 13.3 | [seen aerial] highest roof of the SW block, [seen vo_arch] taller box behind the 1967 block, [LiDAR] below 13.5 |
| | Green hipped atrium roof, 13 m square at 12.0 m to a 5 m lantern, lantern top 13.5 m | [seen aerial] plan shape and lantern, [LiDAR] top |
| | Two metal skylight roofs on the 03 roof, 1 m | [seen aerial] |
| East of x = 5 (2002 hall wing) | Block lobby walls on the OSM footprint 0..7.0 m, flat roof | [seen] ref1 (E face), vo_cana_5 (S face) |
| | Glazed sawtooth returns (edges 3..6 m long), block on the other edges | [seen] E and S faces, [inferred] N face |
| | Hall box x 7..49, y -6.2..20.6, chamfered E corners, 7.0..12.8 m, parapet to 13.2, standing-seam metal | [seen] aerial outline, ref1, vo_cana_5; [LiDAR] below 13.5 |
| | Two tall block piers at the E recess, 13.3 m and 10.1 m | [seen] ref1, scaled with the hall wing |

## Materials

| Item | Tile | Mark |
|---|---|---|
| West storey 01 and 02 | ribbon_window under a cream_precast fascia (0.9 m, 1.4 m) | [seen] vo_arch (1967), vo_cana_5 edge |
| West storey 03 | precast_punched_25, cream tint | [inferred] |
| Ballroom box | cream_precast, blank | [inferred] colour |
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
reliable points are on the hall wing whose heights are not measured directly. After the height fix the
piers, recess wall and hall box still match the photo to ~10 px; the hall box top now sits at the
photo's level. vo_cana5 (view only) is also hand-placed and does not line up well: the photo is a
cropped panorama from closer in; it was used only to read the S face (block, glazing, piers).

## Remaining [inferred]

- N and NW faces (no photo): sawtooth and 1967 fascia treatment copied from the S/E faces.
- Storey 03 walls and the ballroom box colour; exact heights of 03 and the ballroom roof (only the
  LiDAR max and the aerial shadow bound them).
- The hall box's sloped standing-seam edge (seen in ref1 and vo_cana_5) is modelled as a vertical wall.
- Lobby block walls are one 7.0 m height; vo_cana_5 shows lower walls between taller piers on the S face.
