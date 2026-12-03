# BI reference sources

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_qyd_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | Crop 300 x 200 px at original scale (2235 x 1614), offset 1500,400. Oblique aerial from the SSW, winter; shows the SW and SE faces and the roof |

View only (`view_only/`, gitignored, never committed):

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| sv_ne1.png, sv_ne1z.png, sv_ne_e.png | Google Maps Street View, pano CIABIhAH5xk-UUnBDTa8eI4mtnHw on Campus Drive NW (51.0802112, -114.1247206) | UC Geospatial (University of Calgary), via Google Maps | All rights reserved | Captured Jul 2026 (page footer "Image capture: May 2026"). NE face frontal: 6 piers (single, pair, pair, single), 5 strip-window rows over grade, tall fascia, N-bay entrance. Camera `sv_ne1` fitted to 6 pier tops + 2 row lines (rms ~2 px) |
| sv_s1.png, sv_s2.png | Google Maps Street View, pano at (51.0794181, -114.1260358) | UC Geospatial, via Google Maps | All rights reserved | Jul 2026. S stair tower, SW face with B1 at grade, the ST pedway (separate model BR_BI_ST) |
| sv_se1.png | Google Maps Street View, pano at (51.0793354, -114.1251688) | UC Geospatial, via Google Maps | All rights reserved | Jul 2026. SE face mostly hidden by trees |
| vo_esri_z20.jpg, vo_top_sat.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (tiles z20) | Esri, Maxar and contributors | All rights reserved | Vertical roof view (leans NW): penthouse, duct runs, tower domes, pier caps |
| vo_ucal_dji0911_full.jpg | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-03/DJI_0911-Pano-No%20Crane.jpg | University of Calgary | All rights reserved | Drone pano (2020 or earlier), NE face frontal, roof, penthouse, towers |
| vo_ucal_dji0961_full.jpg | https://science.ucalgary.ca/sites/default/files/2019-10/DJI_0961-Pano.jpg | University of Calgary | All rights reserved | Drone pano (2019), NE and SE faces from the E: deep strip-window reveals, piers, tower domes, olive ribbed penthouse, square stacks, silver ducts |
| lidar.npz, lidar_heights.txt, lidar.png | NRCan HRDEM 1 m DSM/DTM (2020), via models/_tools/lidar_heights.py | Natural Resources Canada | Open Government Licence - Canada | All heights (see REFS.md) |

Searched without a usable BI photo: Commons categories "University of Calgary" and "Buildings of the
University of Calgary" (Daderot CC0 set DSC00129-00189 covers EEEL, ICT, ES, Science B, not BI),
Commons search; KartaView API (https://api.kartaview.org/2.0/photo/?lat=51.0799&lng=-114.1257&radius=250:
2016-17 car sequences on Crowchild Trail and campus roads, BI hidden by trees or out of frame);
UCalgary Built History site (https://asc.ucalgary.ca/buildings/, now 404, not archived); UCalgary
Archives file FL0013 "Biological Sciences building 1970-1973" (catalogue only, no images online).

Heights (not a photo): City of Calgary Open Data, "3D Buildings - Citywide"
(https://data.calgary.ca/resource/cchr-krqg.json, query `within_circle(polygon, 51.0799086, -114.1256809, 70)`),
struct_id 1382340, Open Government Licence - City of Calgary. Ground 1106.46 (S corner) to 1111.49
(N corner), rooftop 1137.80 (on the penthouse).

Footprint: OpenStreetMap way/4973054 "Biological Sciences", (c) OpenStreetMap contributors, ODbL.
Floor plans (`data/BI.json`): (c) University of Calgary; only derived outline plots are committed (`refpack/plans/`).
