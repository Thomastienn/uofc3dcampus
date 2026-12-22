# DC (Dining Centre) photo sources

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | Crop 300x200 at (345, 975) of the 2235x1614 original, scaled to 720x480. Winter oblique aerial from the S, roof and S/SW faces |

Footprint: OpenStreetMap way/25603078 (ODbL, (c) OpenStreetMap contributors).

Heights: City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
struct_id 1383020 (queried with `intersects(polygon, <box around DC>)`), Open Government Licence -
City of Calgary. Ground and rooftop elevations and the outline only.

View only (`view_only/`, gitignored, not committed):

| File | URL | Owner | Licence | Use |
|---|---|---|---|---|
| sat.jpg | https://services.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/export (120 m box around the OSM centroid, bboxSR/imageSR 3857, 1024 px) | Esri and partners | All rights reserved | Roof edge, drum size and centre, hip seams, roof units, wing, annexes, N link |
| sv_*.jpg, aerial_2026.jpg | Street View (May 2014, Aug 2026) and City of Calgary Pictometry 2026; URLs in view_only/SHOTS.md | Google, UC Geospatial, City of Calgary | All rights reserved | Every side but N and NE; roofs |
| uc_hero.png | https://www.ucalgary.ca/facilities/buildings-grounds/buildings/dining-centre (hero image, 2020-04/Dining-Centre.png) | University of Calgary | All rights reserved | NW entrance: folded-plate canopy, glazed vestibule, black posts, white piers and dark glazing above |
| landing_008/017/020/021.jpg | https://cumming.ucalgary.ca/news/newly-renovated-dining-centre-gets-more-just-facelift (180927_the-landing-opening-*.jpg) | University of Calgary (Riley Brandt) | All rights reserved | Interior only; not used |
| anc_aerial.jpg, anc_movein.jpg | https://www.ucalgary.ca/ancillary/accommodations-and-events (2026-10/Aerials_MG_1032_FE_0.jpg, Move-In-Day_0.jpg) | University of Calgary | All rights reserved | Checked; DC not shown |
| fs_movein11.jpg, fs_dsc04775.jpg | https://ucalgary.ca/future-students/undergraduate/why-ucalgary/housing-food | University of Calgary | All rights reserved | Checked; interior / people only |
| rozsa_aerial.jpg | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-05/120807_Rozsa_Centre_Aerials_Edited_0001.jpg (listed in RC/refs/SOURCES.md) | University of Calgary | All rights reserved | Checked; DC not shown |
| viewbook.pdf | https://www.ucalgary.ca/ancillary/sites/default/files/teams/11/First-Year%20Residence%20Viewbook%202627.pdf | University of Calgary | All rights reserved | Checked; no DC exterior |

Searched without usable results: Wikimedia Commons text search and geosearch (350 m: only
UofC-Aerial.JPG), Flickr web search "university of calgary dining centre" (sports and interior
photos only), KartaView API (no photos within 150 m), UCalgary digital collections (1987 oblique
aerial CU15109535 exists but the site refuses curl).

Added for the archkit remodel (view-only, gitignored): `hero_full.png` / `hero_768.jpg` = the UCalgary hero photo (same
URL as uc_hero.png above, 1500x600 hero style, University of Calgary, all rights reserved); `lidar.npz`,
`lidar_heights.txt`, `lidar.png` = NRCan HRDEM 1 m DSM/DTM (2020), Open Government Licence - Canada, from
`models/_tools/lidar_heights.py DC`.
