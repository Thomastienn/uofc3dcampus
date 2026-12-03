# EDT (Education Tower) photo sources

Committable photos (free licences), downscaled to 768 px max on the long side.

| File | URL | Author | Licence | Shows |
|---|---|---|---|---|
| ref1_aerial_qyd.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd (Wikimedia Commons) | CC BY 2.5 | Crop 240 x 200 px at offset 1620,770 of the 2235 x 1614 original, upscaled x3 to 720 x 600. Oblique winter aerial from the SSW: SW and SE faces, roof and penthouse, EDC in front, Scurfield Hall link at right |

Footprint: OpenStreetMap way/4973049 (Education Tower), (c) OpenStreetMap contributors, ODbL.
Floor plans: `data/EDT.json`, (c) University of Calgary; only derived outline plots are committed.
Height: City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
struct_id 1383024, Open Government Licence - City of Calgary: ground 1107.49-1107.86 m, rooftop
1161.31 m (point in the penthouse area), so 53.6 m above grade.

Heights: NRCan HRDEM 1 m LiDAR (2020) DSM/DTM, Open Government Licence - Canada
(`models/_tools/lidar_heights.py`; derived rasters in `view_only/lidar.*`, not committed).

View only (`view_only/`, gitignored, not committed):

| File | URL | Author | Licence | Shows |
|---|---|---|---|---|
| sv_se.png | Google Maps Street View, photo sphere at 51.0765678,-114.1258815 (h 340, 60y) | UC Geospatial (Jul 2026) | Google terms, view only | SE face square-on, wing SE face |
| sv_ne.png | Google Maps Street View, photo sphere at 51.077317,-114.1256817 (h 241, 75y) | UC Geospatial (Jun 2026) | Google terms, view only | NE face, skybridge |
| sv_w*.png, sv_nw*.png | Google Maps Street View, photo sphere at 51.0771708,-114.1265325 and 51.0772609,-114.1265254 | UC Geospatial (Jun 2026) | Google terms, view only | SW face above the wing, wing NW face (NW face blocked by trees) |
| vo_esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (90 x 90 m, 768 px) | Esri World Imagery | Esri terms, view only | Roof, penthouse, yard |
| vo_esri_aerial.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox 120 x 120 m around the OSM centroid, 800 px, 0.15 m/px) | Esri World Imagery | Esri terms, view only | Roof top-down with lean: penthouse (roofed NW part, open screened SE part), NE and SE faces, Scurfield Hall link roof |
| vo_ucal_hero_davebrown.jpg | https://live-ucalgary.ucalgary.ca/facilities/buildings-grounds/buildings/education (hero, credited Dave Brown, Flickr 6821580642) | Dave Brown | unknown / all rights reserved | Tower from below: blank white end face with a vertical groove, long face with precast fins and punched windows |
| vo_group2_restack1.jpg | https://www.group2.ca/wp-content/uploads/2019/02/UofC-Education-Tower-Restack-1.jpg (project page https://www.group2.ca/projects/u-of-c-education-tower/) | GROUP2 Architecture | all rights reserved | Night view of the entrance wing SE face: glazed ground floor with doors, 2-storey curtain wall above, tower at right, blank block at left |
| vo_flickr_97067591.jpg | https://www.flickr.com/photos/98471558@N00/97067591 (copied from models/EDC/refs/view_only) | 98471558@N00 | all rights reserved | SW face square-on at sunset over EDC: punched-window grid, fins above the parapet, penthouse with antennas |
| vo_flickr_50420182436.jpg | https://live.staticflickr.com/65535/50420182436_6f0c3281d1_b.jpg (Flickr search "education tower calgary"; owner not identified) | unknown | all rights reserved | Cream tower with punched windows on two faces; identity as EDT probable, not certain; not used for measurement |

Searched without a usable EDT photo: Wikimedia Commons (category University of Calgary and Buildings
of the University of Calgary, full-text search; the Jgcab plaza/campus photos show Social Sciences),
UCalgary news (2016 renovation article: no images in the HTML), GROUP2 project page (one exterior,
rest interior), Flickr web search (2 queries), KartaView API (71 frames within 300 m; none shows
EDT, the towers in frame are other buildings), web search. Openverse skipped.
