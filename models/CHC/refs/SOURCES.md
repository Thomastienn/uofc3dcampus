# CHC (Craigie Hall Block C) reference sources

Every Craigie Hall photo found, with the blocks and faces it shows, for reuse by the CHD, CHE,
CHF and CHG agents. Craigie Hall: C is the 3-storey bar (plus lecture-theatre wing) NE of D;
D is the tall slab (6 storeys + stone/louvre stair-lift tower) SW of C.

## Committable photos (refs/, max 768 px)

| File | URL | Author | Licence | Shows |
|---|---|---|---|---|
| ref1_jgcab.jpg | https://commons.wikimedia.org/wiki/File:University_of_Calgary_Craigie_Hall.jpg | Jgcab (Wikimedia Commons) | CC BY-SA 4.0 | From the SE at ground, looking NW/up. CHD SE face (fins, F01-F06, glazed stair column, buff stone lift tower with dark louvre on top) on the left; CHC SE face (piers, 3 storeys) and CHC white penthouse on the right. Camera fitted (rms ~1.4 px) |
| ref2_qyd_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd (Wikimedia Commons) | CC BY 2.5 | Crop 400 x 260 at +980+820 of the 2235 x 1614 original, scaled to 768 px. Oblique winter aerial from the S: CHD slab and tower, CHC SE face and roof, MFH at the right. Low resolution, old (before later roof changes?) |

## View-only (refs/view_only/, gitignored, never commit)

| File | URL | Author / licence | Shows |
|---|---|---|---|
| vo_uc_hero.png | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-04/craigie_hall_0.png (hero of https://www.ucalgary.ca/facilities/buildings-grounds/buildings/craigie-hall) | University of Calgary, all rights reserved | From the SE close to CHC, looking SW along the SE faces: CHC SE face (piers, 3 window rows, coping), CHC white penthouse with louvre and guard rail, CHD SE face, CHD glazed stair column and lift tower |
| vo_heritage.jpg | https://calgaryheritage.org/wp/wp-content/uploads/2025/09/Craigie-Hall-2940-University-Way-NW-Calgary-June-2025-Anthony-Imbrogno-scaled.jpg (article https://calgaryheritage.org/wp/celebrating-calgary-150-booms-and-busts-part-two/) | Anthony Imbrogno / Calgary Heritage Initiative, all rights reserved | From the S (University Way), summer 2025: CHD SE face and tower (left), CHC SE face and penthouse (centre), glazed "Craigie Hall" entrance at the right edge (E end of CHC or the link toward MFH) |
| vo_esri.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox -114.129703,51.076382,-114.128559,51.077016, 800 x 700) | Esri, Maxar and contributors, view only | Roofs of CHC (F03 roof, NW F02 strip, theatre-wing roof with HVAC units, white penthouse), part of CHD, TFDL, MFH. Leaned: roofs shift ~4-5 m NE of the plans |
| c_craigie.jpg, c_aerial.jpg | the two Commons files above, full size | as above | originals of ref1 / ref2 |
| cands/ | Commons Category:University_of_Calgary thumbnails, dailyhive MacKimmie article images | various | screened, none shows Craigie Hall |

Searched without finding more Craigie Hall exteriors: Wikimedia Commons (full-text "Craigie Hall
Calgary", "Calgary Hall", Category:University of Calgary and Category:Buildings of the
University of Calgary, Daderot's UCalgary set), Wikipedia article images, UCalgary facilities,
classroom-booking and news pages, The Gauntlet, web search (Flickr, YouTube, architect pages).
KartaView API was unreachable. No photo of the CHC NW (theatre wing), NE or SW faces was found.

## Data

- Footprint: UCalgary wayfinding floor plans `data/CHC.json` (c) University of Calgary, placed by
  `data/layout.json`; only derived outline plots in `refpack/plans/` are committed.
- Cross-check: OSM way/4973053 "Craigie Hall" (whole complex, building:levels 7, height 30),
  (c) OpenStreetMap contributors, ODbL. Fetched once from the OSM API map call.
- Heights: City of Calgary Open Data "3D Buildings - Citywide"
  (https://data.calgary.ca/resource/cchr-krqg.json), struct_id 1557113 covers the whole complex
  (ground 1106.89-1108.79 m, rooftop 1138.71 m = CHD tower); struct_id 4897 is the MFH pedway
  (rooftop 1116.89 m). Open Government Licence - City of Calgary. Not usable per block.

## Remodel additions

- Heights: NRCan HRDEM 1 m LiDAR DSM/DTM 2020 (Open Government Licence - Canada) via models/_tools/lidar_heights.py CHC; derived raster stays in refs/view_only/ (gitignored).
- Entrance positions: data/osm_paths.json entrances, (c) OpenStreetMap contributors, ODbL.
