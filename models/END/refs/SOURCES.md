# END reference sources

Committable (free licence): none. No CC0 / CC BY / CC BY-SA / PD photo showing Engineering Block D
was found, so `refs/` holds no images.

View-only material (`view_only/`, gitignored, never committed).

2026-12 remodel (archkit) used:

| File | URL | Author | Licence | Used for |
|---|---|---|---|---|
| p2_150.jpg, p2_200.jpg | Google Maps Street View pano B0cEgk7Iw5hjfWV2phLPNA (51.0808419, -114.1326767, N parking lot, 2025), via https://streetviewpixels-pa.googleapis.com/v1/thumbnail?panoid=...&yaw=...&pitch=...&thumbfov=... | Google | Google terms | N face, B1, heights, camera fit |
| th1.jpg, p1_*.jpg | Google Maps Street View pano wJOEpugwM7OOR1Y1zIKkmg (51.0807897, -114.1329741, NW service lane, 2026 watermark), same endpoint | Google | Google terms | NW corner, blue W overcladding, CCIT link |
| esri/t_*.jpg, esri/mosaic.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/20/{y}/{x} (3 x 3 tiles around the centroid) | Esri, Maxar et al. | Esri terms | roof split, units, outline |
| lidar.npz, lidar_heights.txt, lidar.png | NRCan HRDEM 1 m DSM/DTM (2020) via models/_tools/lidar_heights.py | Natural Resources Canada | Open Government Licence - Canada | roof level, units, neighbour heights |

Earlier passes (files since deleted) used:

| File | URL | Author | Licence | Used for |
|---|---|---|---|---|
| vo_esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bboxSR/imageSR 3857, model x -60..60, y -50..60, 1200 x 1100, 0.1 m/px) | Esri, Maxar et al. | Esri terms | roof split, machine room, W-wall lean (height) |
| vo_uc_image-20-aerial_view.jpg | https://ucalgary.ca/news/sites/default/files/2019-06/image-20-aerial_view.jpg (article https://ucalgary.ca/news/engineering-complex-built-block-block) | University of Calgary Archives | All rights reserved | 1983 aerial: N and W faces, height, camera fit |
| vo_uc_image-19-explansion-of-schulich.jpg | https://ucalgary.ca/news/sites/default/files/2019-06/image-19-explansion-of-schulich.jpg | University of Calgary | All rights reserved | looked at: Block G pit, END not identifiable |
| ad_*.jpg (Schulich_Exterior_2, _south_facade, presentation_dwgs 1-7, Atrium 1-3; dwg6/dwg7 also as large_jpg) | https://www.archdaily.com/874908/schulich-school-of-engineering-redevelopment-and-expansion-diamond-schmitt-architects-plus-gibbs-gage-architects | Diamond Schmitt Architects / ArchDaily | All rights reserved | elevations/sections of Block G; END only as a cut-out, not used for numbers |
| uc/161114_*, 161115_*, 161007_*, 170303_*.jpg | https://ucalgary.ca/news/university-calgary-officially-opens-upgraded-engineering-complex, https://ucalgary.ca/news/background-canadian-natural-resources-limited-engineering-complex-facts, https://www.ucalgary.ca/facilities/buildings-grounds/buildings/canadian-natural-resources-engineering-complex | University of Calgary | All rights reserved | looked at: Block G and atrium only |
| uc/rjc_N48, N106, N119, N131.jpg | https://www.rjc.ca/project-details/cnrl-engineering-complex.html | RJC Engineers | All rights reserved | looked at: Block G only |
| kv/*.jpg (file name = photo id, 22 photos) | https://api.kartaview.org/2.0/photo/?lat=51.08085&lng=-114.13265&radius=80 (headings 150-225), images via cdn.kartaview.org | KartaView contributors | CC BY-SA 4.0 | all on roads ~100 m N; END not visible |

Searched without a usable END photo: web search (UCalgary news, Schulich history, risk-management
evacuation maps, DSAI, ArchDaily, RJC, GEC, parking pages, Flickr via web search, campus tour videos),
Wikimedia Commons full-text search ("University of Calgary engineering", "Schulich School of Engineering",
"Calgary engineering block") and geosearch within 400 m (Sharon Hahn Darlin April 2022 CC BY 2.0 set:
ICT/EEEL/32 Ave views, END not visible), KartaView sequences 552537/552555 (only pass ~95 m SW), Commons File:UofC-Aerial.JPG (Qyd, CC BY 2.5; END hidden
behind CCIT, see models/CCIT/refs/), KartaView API, other buildings' SOURCES.md (ENA, ENC, ENE,
ENG, CCIT).

Heights: City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json,
struct_id=1557085) lumps the whole engineering complex into one structure: ground 1109.0 m (north,
~60 m N of END) to 1115.7 m (south), rooftop max 1156.0 m (far east). It gives no END height, only
the ground falling to the north.

Footprint: OpenStreetMap way/270493218 "Engineering Block D", (c) OpenStreetMap contributors, ODbL.
Floor plans: data/END.json (c) University of Calgary; only the derived outline plots in
`refpack/plans/` are committed.
