# MFH reference sources

## Committable photos (refs/)

| File | URL | Author | Licence |
|---|---|---|---|
| ref1_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG (480 x 300 crop at +1130+740 of the 2235 x 1614 original, not rescaled) | Qyd (Wikimedia Commons) | CC BY 2.5 |

No other freely licensed exterior photo of Murray Fraser Hall was found. Searched: Wikimedia
Commons (full-text and file search, Category:University of Calgary, Daderot's UCalgary set),
UCalgary facilities / law / ancillary / news pages, web search, KartaView around the building.
The Flickr photo titled "Murray Fraser Hall" (MDV, 5401511164, CC BY-NC-ND) shows red brick and
is most likely UVic's Fraser Building; it was not used. KartaView photos are CC BY-SA but were
kept view only (low quality, phone frames).

## View-only (refs/view_only/, gitignored, never commit)

| File | URL | Author | Licence | Use |
|---|---|---|---|---|
| vo_uc_hero.jpg | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-04/Murray%20Fraser%20Hall.jpg (hero of https://ucalgary.ca/facilities/buildings-grounds/buildings/murray-fraser-hall) | University of Calgary | all rights reserved | E and S faces, storey rows, materials; camera fitted (vo_hero) |
| vo_uc_mfh2.jpg | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-04/mfh.jpg (same page) | University of Calgary | all rights reserved | interior lecture, not used |
| vo_swann.jpg | https://law.ucalgary.ca/sites/default/files/2022-06/211007_Naturalizing_Swann-Mall-009_reduced.jpg (hero of https://law.ucalgary.ca/contacts, alt "Murray Fraser Hall and the MacKimmie Tower") | University of Calgary | all rights reserved | NE terraces, F01 NE side, N tip (vo_swann) |
| vo_law50.png | https://law.ucalgary.ca/sites/default/files/2026-11/50th-header.png | University of Calgary | all rights reserved | 1970s archive photo, not used |
| vo_law_banner.jpg, vo_law_tile.jpg | https://law.ucalgary.ca/ (banner Landmarks_011A7975_FE.jpg, tile 2021-04/Landmarks_011A0046_F.jpg) | University of Calgary | all rights reserved | other campus views, not used |
| vo_anc_hero.jpg | https://www.ucalgary.ca/ancillary/sites/default/files/styles/ucws_hero_cta_desktop/public/2020-01/GreenSpaces_011A8753_F.jpg (hero of https://www.ucalgary.ca/ancillary/accommodations-and-events/conference-and-events/classrooms/murray-fraser-hall-building) | University of Calgary | all rights reserved | F01 white precast frame and glazing, close up |
| kv_131275065.jpg | KartaView photo 131275065 (https://api.kartaview.org/2.0/photo/?lat=51.0771&lng=-114.1283&radius=120, imageProcUrl) | KartaView contributor | CC BY-SA 4.0, kept view only | pedway deck and cladding |
| kv_100414401.jpg | KartaView photo 100414401 (API query at lat 51.0771 lng -114.1265) | KartaView contributor | CC BY-SA 4.0, kept view only | E face from the E |
| kv_205625749.jpg, kv_205625763.jpg, kv_131274757.jpg | KartaView photos (same API queries) | KartaView contributors | CC BY-SA 4.0, kept view only | glare / TFDL bridge, not MFH; not used |
| wm1-4.jpg | Commons: MacKimmie_Library_Tower_-_University_of_Calgary_-_DSC00129.JPG, University_of_Calgary_Bridge.jpg, University_of_Calgary_Outdoor_Seating.jpg, Demo_-_University_of_Calgary_-_DSC00161.JPG (Special:FilePath, width 800) | Daderot and others | free licences | checked, do not show MFH; not used |
| vo_esri.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bboxSR/imageSR 3857, 140 x 140 m around the centroid, 700 x 700) | Esri, Maxar and contributors | Esri terms, view only | roof terraces, penthouse, plaza, pedway (vo_top) |
| sv_se2.png, sv_s1.png, sv_nw4.png, sv_ne3.png | Google Maps photo spheres (Street View user photos near 51.07668,-114.12782; 51.07654,-114.12819; 51.07725,-114.12908; 51.07742,-114.12818) | UC Geospatial (Google Maps contributor), Jul/Sep 2026 | Google terms, view only | faces S, E, SW, NW, NE; cmp cameras sv_* |
| lidar.npz, lidar.png, lidar_heights.txt | NRCan HRDEM 1 m DSM/DTM (2020), via models/_tools/lidar_heights.py | Natural Resources Canada | Open Government Licence - Canada (kept view only as rasters) | every height |

## Heights

Primary: NRCan HRDEM LiDAR (above). Backup, used by the old model:

City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json,
`$where=within_circle(polygon, 51.0771, -114.1283, 90)`), Open Government Licence - City of Calgary:
struct_id 1557106 (MFH with the plaza rooms; ground 1105.38-1108.44 m, rooftop 1125.76 m) and
struct_id 4897 (MFH-CHC pedway; ground 1105.87-1108.25 m, rooftop 1116.89 m; its outline gives
the pedway in build.py).

## Footprint

OSM way/4976657 "Murray Fraser Hall", (c) OpenStreetMap contributors, ODbL.

## Plans

`data/MFH.json` UCalgary wayfinding floor plans (c) University of Calgary. Only the derived
outline plots in `refpack/plans/` are committed.
