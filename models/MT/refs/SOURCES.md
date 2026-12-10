# MT reference sources

## Committable photos (refs/)

Both predate the 2017-19 re-clad: they show the old 1972 tower, not the current look (reference only, `REFS = 0`).

| File | URL | Author | Licence | Shows |
|---|---|---|---|---|
| commons_2007_darcy.jpg | https://commons.wikimedia.org/wiki/File:MacKimmie_Library_Tower,_2007-07-04.jpg | D'Arcy Norman | CC BY 2.0 | old tower from below, 2007-07-04 (downscaled to 768 px) |
| commons_2013_daderot.jpg | https://commons.wikimedia.org/wiki/File:MacKimmie_Library_Tower_-_University_of_Calgary_-_DSC00129.JPG | Daderot | CC0 | old tower, beige precast fins, 2013-09-20 (downscaled to 768 px) |

No CC0 / CC BY / CC BY-SA / PD photo of the re-clad tower (2019) was found. Searched: Wikimedia Commons (Category:MacKimmie Library Tower, full-text "MacKimmie", geosearch 400 m around the tower), KartaView (no coverage
within 200 m), web searches (UCalgary news / facilities / sustainability pages, DIALOG,
Knippers Helbig, Bird, Transsolar, Sustainable Business News, Canadian Architect, Archpaper,
CBE Facade Map, Skyscraper Center, Gauntlet, Flickr via web search). DIALOG, Archpaper and the
CBE Facade Map serve script-only pages. Not tried: Mapillary, Flickr CC search.

## View-only (refs/view_only/, gitignored, never commit)

Re-fetched for the 2026 remodel: `vo_fac_hero_048.jpg`, `vo_kh_142621.jpg`, `vo_kh_142631.jpg`
(rows below) plus these new view-only files:

| File | URL | Author | Licence | Use |
|---|---|---|---|---|
| svC.png, svA.png, svN.png, svSE.png | Google Maps Street View, panos at 51.0763055,-114.1279817 / 51.0786229,-114.1280758 / 51.0782841,-114.1301205 / 51.0767357,-114.1277014 | UC Geospatial (University of Calgary) via Google | Google terms, view only | Jul/Sep 2026 facade and silhouette; cameras `vo_svC`, `vo_svA` |
| sv_S_door.png, sv_S_zoom.png (+ sv_S_h60, sv_E_*, sv_NE_zoom, sv_N_A: no MT door) | Google Maps Street View, pano 51.0770279,-114.1288399 (h 354, 80y; zoom 45y), Sep 2026; see `refs/view_only/SHOTS.md` | UC Geospatial via Google | Google terms, view only | S/SE door bay; cameras `vo_S_door`, `vo_S_zoom`, `ent_SE` |
| esri_z19.jpg, esri_z19c.jpg, esri_z20.jpg, sat/ | Esri World Imagery tiles (server.arcgisonline.com .../World_Imagery/MapServer/tile/{z}/{y}/{x}), z19-20 | Esri, Maxar and contributors | Esri terms, view only | roof layout; camera `vo_top` |
| lidar.npz, lidar.png, lidar_heights.txt | NRCan HRDEM 1 m DSM/DTM (2020) via `models/_tools/lidar_heights.py` | Natural Resources Canada | Open Government Licence - Canada | every height |

Commons recheck (Dec 2026): geosearch 300 m and "MacKimmie" search found only the 2007
pre-renovation photos and CC0 2026 photos of other subjects; still no committable photo.

| File | URL | Author | Licence | Use |
|---|---|---|---|---|
| vo_fac_hero_048.jpg | https://www.ucalgary.ca/facilities/buildings-grounds/buildings/mackimmie-tower (hero, 2023-05/230523_Spring-Season-on-Campus-048.jpg) | University of Calgary | all rights reserved | NE face + SE face raking, from the E plaza; colonnade, skin, corner rounding; camera fit `vo_h48` |
| vo_kh_142621.jpg | https://www.knippershelbig.com/en/projects/mackimmie-tower/ (142621-picture.jpg) | Knippers Helbig (facade engineer) | all rights reserved | NE face, long lens from the ENE; top silhouette; cmp `vo_kh_142621` |
| vo_kh_142630.jpg, vo_kh_142631.jpg | same page (142630, 142631) | Knippers Helbig | all rights reserved | ENE view with HNSC; corner from below, pleated panels |
| vo_kh_142624.jpg, vo_kh_142629.jpg | same page (142624, 142629) | Knippers Helbig | all rights reserved | pleated outer-skin panel detail |
| vo_kh_142625.jpg, vo_kh_142626.jpg | same page (142625, 142626) | Knippers Helbig | all rights reserved | 1972 precast tower before re-clad; double-skin section drawing |
| vo_uc_spring2023_037.jpg | https://www.ucalgary.ca/facilities/buildings-grounds/buildings/hunter-student-commons (2023-05/230523_Spring-Season-on-Campus-037.jpg), shared with models/HNSC | University of Calgary | all rights reserved | MT behind HNSC from the ENE lawn; top silhouette |
| vo_uc_spring2023_010.jpg | https://ucalgary.ca/news/mackimmie-complex-project-wins-design-excellence-award (2024-01/230606_Spring-Campus-010.jpg), shared with models/HNSC | University of Calgary | all rights reserved | lower NW/NE corner at the HNSC entrance plaza; recessed ground storey, pleats |
| vo_uc_190617_005.jpg, vo_uc_190620_004.jpg, vo_uc_190620_007.jpg, vo_uc_190626_005.jpg | https://www.ucalgary.ca/news/mackimmie-tower-ucalgarys-first-net-zero-carbon-building-opens-its-doors (2019-08/…) | University of Calgary | all rights reserved | skin close-ups, full tower from below during completion |
| vo_uc_190402_006.jpg, vo_uc_190402_025.jpg, vo_uc_zero_award.jpg | https://ucalgary.ca/news/tags/mackimmie-redevelopment (2019-07/190402_MacKimmie-Redevelopment-006.jpg, 2019-04/smaller-mackimmie-redevelopment-025.jpg, 2020-10/200915_Zero-Carbon-Award-002.jpg) | University of Calgary | all rights reserved | skin detail, tower under construction (16 floors), base and plinth |
| vo_sbiz_1.jpg, vo_sbiz_2.jpg | https://sustainablebiz.ca/u-of-calgarys-mackimmie-complex-highlights-green-innovation | Riley Brandt / University of Calgary | all rights reserved | tower from below during construction |
| vo_render_view1.jpg, vo_render_view3.jpg | https://ucalgary.ca/news/mackimmie-complex-and-professional-faculties-building-redevelopment-project-plans-revealed (2019-05/mackimmie_ext_mar2018_view1/3_night_final.jpg) | DIALOG (rendering) | all rights reserved | design-stage massing, top silhouette |
| vo_esri_roof.jpg | Esri World Imagery export (server.arcgisonline.com …/World_Imagery/MapServer/export), 100 x 100 m around the centroid | Esri, Maxar and contributors | Esri terms, view only | roof: PV field, central penthouse, skin rim with rounded corners |

## Heights

NRCan HRDEM 1 m LiDAR (2020), Open Government Licence - Canada: all model heights (see above).
Backup, used by the old model only:

City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
struct_id 2605465, Open Government Licence - City of Calgary: ground 1104.47-1109.01 m, rooftop
1177.42 m.

## Footprint

OSM way/4973052 "MacKimmie Tower", (c) OpenStreetMap contributors, ODbL.

## Plans

`data/MT.json` UCalgary wayfinding floor plans (c) University of Calgary. Only the derived
plots in `refpack/plans/` are committed.
