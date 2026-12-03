# CHD (Craigie Hall Block D) photo and data sources

## Committed (free licences, downscaled)

| File | Source | Author | Licence | Shows |
|---|---|---|---|---|
| `ref1_jgcab.jpg` (614 x 768) | https://commons.wikimedia.org/wiki/File:University_of_Calgary_Craigie_Hall.jpg | Jgcab (2016) | CC BY-SA 4.0 | CHD SE face (east part), glass stair, east core and P1 from the SE; CHC SE face in front right |
| `ref2_qyd_aerial.jpg` (560 x 360 crop) | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd (2007) | CC BY 2.5 | Aerial crop: CHD SE face, roof, P1 box at the NE end; CHC, CHE around it. Massing only (too coarse for a camera fit) |

## View only (`refs/view_only/`, gitignored, not committed)

| File | URL | Licence | Shows |
|---|---|---|---|
| `wm_craigie.jpg`, `wm_aerial.jpg` | originals of the two Wikimedia files above | CC BY-SA 4.0 / CC BY 2.5 | as above |
| `uc_hero.png` | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-04/craigie_hall_0.png (page https://www.ucalgary.ca/facilities/buildings-grounds/buildings/craigie-hall) | UCalgary, all rights reserved | CHD SE face along its length from the SE, glass stair, stone east face of the stair, light-grey F04-F06 overhang; CHC SE face and white penthouse in front |
| `fl_5858424313.jpg` | https://www.flickr.com/photos/14259302@N07/5858424313/ ("falcon house", fishercmm, 2011) | all rights reserved | CHD NW face, east part: stone NE core with a glass strip rising above the slab, pier facade and fascia |
| `fl_5858426605.jpg` | https://www.flickr.com/photos/14259302@N07/5858426605/ (fishercmm, 2011) | all rights reserved | Craigie Hall in the distance from the TFDL site (W side), CHD slab roofline |
| `uc_history_1960s.jpg` | https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2019-10/Calgary_Hall_the_library_Science_A_Science_B_and_Administration.jpg (page https://ucalgary.ca/about/our-history/changing-face-campus) | UCalgary archives, all rights reserved | 1960s aerial of Calgary Hall blocks (historic massing only) |
| `sv_se_h345.png`, `sv_sw_h300.png`, `sv_se_detail.png` | Google Maps Street View photosphere by UC Geospatial, May 2026, @51.0761872,-114.1296396 (pano CIABIhC11KIIc-F-E6GCC1rJDfEj) | Google terms, view only | CHD SE face (west part), west glass stair, slot/panel detail |
| `sv_east_h300.png` | Google Maps Street View photosphere by UC Geospatial, May 2026, @51.0763685,-114.1288313 | Google terms, view only | CHD east end: glass stair, stone, P1, overhang; CHC in front |
| `fl_5858424313.png` | browser capture of the Flickr photo above | all rights reserved | as above |
| `esri_z20.jpg` | Esri World Imagery tiles z20, https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x} (90 x 90 m around the CHD origin) | Esri terms, view only | Roof: gravel, coping teeth, glazed roof strip, P1, west core |
| `lidar.npz`, `lidar.png`, `lidar_heights.txt` | NRCan HRDEM 1 m LiDAR DSM/DTM (2020) via `models/_tools/lidar_heights.py` | Open Government Licence - Canada | Heights of the roof (27.6), P1 (31.8), cores, ground by side |
| `esri.jpg` | Esri World Imagery export, https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox 80 x 80 m around the CHD origin) | Esri terms, view only | Roof: gravel slab roof with a linear rooftop strip, raised west core, P1 box at the NE end |

Searched without usable results: KartaView (api.kartaview.org photos within 120 m are all on
University Way looking at the Art Parkade; the 2016 north-facing frames are gone), Wikimedia
Commons search "Craigie Hall Calgary" (only the two files above). Two more Flickr photos
(entheos_fog 2400495490, 2400495494) were taken from inside Craigie Hall and do not show it.

## Data

- Heights: NRCan HRDEM 1 m LiDAR (2020), Open Government Licence - Canada. F01 floor level:
  `data/floor_levels.json` (1108.7 m asl).

- Footprint: UCalgary floor plans CHD F01-F06, B1, P1 (© University of Calgary), placed by
  `data/layout.json`; only derived outline plots are committed (`refpack/plans/`).
- Cross-check: OpenStreetMap way/4973053 "Craigie Hall" (whole complex, building:levels 7,
  height 30), ODbL, © OpenStreetMap contributors; one Overpass request.
- Height cross-check (2025 build): City of Calgary Open Data "3D Buildings - Citywide"
  (https://data.calgary.ca/resource/cchr-krqg.json), struct_id 1557113 (Craigie Hall complex):
  ground 1106.89-1108.79 m, rooftop 1138.71 m. Open Government Licence - City of Calgary.
- Neighbour placement read from `models/CHC/build.py` (CHC coping 13.4 m, its SW wall 5 cm
  inside the shared CHC/CHD line) and `models/CHE/refpack/plans/outlines.json`.
