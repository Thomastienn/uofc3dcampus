# HDL reference sources

No committable (CC0 / CC BY / CC BY-SA / public domain) photo of the High Density Library was
found. Searched: Wikimedia Commons (full-text "High Density Library Calgary", "Spy Hill campus
Calgary"), web search for Flickr / Commons, Kasian, CANA, Williams Engineering, RJC, UCalgary
news and facilities pages, University Affairs, The Gauntlet. Commons File:UofC-Aerial.JPG shows
the main campus only (HDL is on the Spy Hill campus, about 9 km NW).

Footprint data: OpenStreetMap way/307470170 (ODbL), used for the model origin. The modelled
outline is the UCalgary wayfinding plan F02 outer ring (© University of Calgary, derived outline
only, see `../refpack/plans/`).

View-only files (`view_only/`, gitignored, never commit):

| File | URL | Author | Licence |
|---|---|---|---|
| vo_kasian_0.jpg | https://kasian.com/wp-content/uploads/2022/01/High-density-library-kasian.jpg | Kasian | all rights reserved |
| vo_kasian_1.jpg | https://kasian.com/wp-content/uploads/2022/01/high-density-library-1.jpg | Kasian | all rights reserved |
| vo_kasian_2.jpg | https://kasian.com/wp-content/uploads/2022/01/high-density-library-2.jpg | Kasian | all rights reserved |
| vo_williams.jpg | https://williamsengineering.com/wp-content/uploads/2023/01/HDL.jpg | Williams Engineering | all rights reserved |
| vo_ucnews.jpg | https://ucalgary.ca/news/sites/default/files/styles/ucws_image_desktop/public/2019-05/high-density-library-exterior.jpg | University of Calgary | all rights reserved |
| vo_cana_p1.jpg | https://www.cana.ca/get/files/image/galleries/Expansion.jpg | CANA | all rights reserved |
| vo_cana_p2a.jpg | https://cana.ca/get/files/image/galleries/HDL_Resized_2.jpg | CANA | all rights reserved |
| vo_cana_p2b.jpg | https://cana.ca/get/files/image/galleries/HDL_resized_3.jpg | CANA | all rights reserved |
| vo_ucfac.jpg | https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/styles/ucws_hero_cta_desktop/public/2020-05/High%20Density%20Photo%201%20Updated.jpg | University of Calgary | all rights reserved |
| vo_ua.jpg | https://universityaffairs.ca/wp-content/uploads/2024/11/UA-2020-NovDec_03_Campus_PPT-644x374-1.jpg | University Affairs | all rights reserved |
| vo_esri_sat.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox -114.21569,51.15890,-114.21339,51.16034) | Esri World Imagery | view only |

Heights: NRCan HRDEM 2020 1 m LiDAR (open government licence), read with `_tools/lidar_heights.py`
(wing 12.0, storage strips 12.7 / 13.5, rooftop unit 15.7 m above z 0). Remodel on archkit: see `build.py`.

Street View (view-only, never committed): 15 screenshots of 5 panos, UC Geospatial, Jul 2026, Google, all rights reserved; list in the main checkout `refs/view_only/SHOTS.md`.
