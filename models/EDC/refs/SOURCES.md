# EDC (Education Classroom Block) photo sources

Committable photos (free licences), downscaled to 768 px max on the long side.

| File | URL | Author | Licence | Shows |
|---|---|---|---|---|
| ref1_aerial_qyd.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd (Wikimedia Commons) | CC BY 2.5 | Crop 300 x 220 px at offset 1510,840 of the 2235 x 1614 original, upscaled x2.5 to 750 x 550. Oblique winter aerial from the SSW: SW and SE faces, roof, penthouse, Education Tower behind |

Footprint: OpenStreetMap way/4973050 (Education Block), (c) OpenStreetMap contributors, ODbL.
Floor plans: `data/EDC.json`, (c) University of Calgary; only derived outline plots are committed.

View only (`view_only/`, gitignored, not committed):

| File | URL | Author | Licence | Shows |
|---|---|---|---|---|
| vo_esri_aerial.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox 110 x 110 m around the OSM centroid, 768 px, 0.143 m/px) | Esri World Imagery | Esri terms, view only | Roof, top-down: gravel roof with seams, white parapet, one penthouse ~15 m from the SE end, link roof to the Education Tower on the NE face |
| vo_flickr_97067591.jpg | https://www.flickr.com/photos/98471558@N00/97067591 | 98471558@N00 ("ivory tower?") | All rights reserved | Education Tower at sunset with a low cream block in front, probably the EDC SW face: blank precast with groups of tall slot windows, columns at the ground floor |
| vo_esri_wide.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (Web Mercator bbox for model x -70..110, y -80..100 m, 1200 px, 0.15 m/px) | Esri World Imagery | Esri terms, view only | Roof of EDC and EDT, top-down, morning shadows: penthouse position, size and shadow; parapet shadow |
| vo_anc_drone.jpg | https://ucalgary.ca/ancillary/accommodations-and-events/conference-and-events/classrooms/education-block-building (hero image DJI_0780-Pano.jpg) | University of Calgary | All rights reserved | Drone pano from the NE: Education Tower, EDC NE face with vertical pilasters and no windows, roof seams |
| vo_fac_hero.jpg | https://www.ucalgary.ca/facilities/buildings-grounds/buildings/education (hero, credited Dave Brown, Flickr 6821580642) | Dave Brown | All rights reserved | Education Tower only, not used |
| vo_fac_img.jpg | same page, Education_011A0495_F.jpg | University of Calgary | All rights reserved | EDT interior signage, not used |
| vo_kv_101016633.jpg, vo_kv_131271897.jpg, vo_kv_131274717.jpg, vo_kv_163924709.jpg, vo_kv_202517617.jpg | https://api.kartaview.org/2.0/photo/?lat=51.0768&lng=-114.1265&radius=150 (imageProcUrl of each id) | KartaView contributors | KartaView terms, view only | Street views near the campus; none shows EDC, not used |

Heights: City of Calgary Open Data "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
queried within 120 m of the centroid: no EDC structure. EDT is struct 1383024 (ground 1107.5, roof
1161.3). Open Government Licence - City of Calgary.

Heights: NRCan HRDEM 1 m LiDAR DSM/DTM (2020, Open Government Licence - Canada), via
`models/_tools/lidar_heights.py EDC`; outputs in `refs/view_only/` (gitignored). Roof 13.5 m, penthouse
16.5 m above the ground datum (1107.75 m asl).
Entrance positions: OpenStreetMap entrance nodes near way/4973050 (osm_paths.json), (c) OpenStreetMap contributors, ODbL.

Street View (view only, refs/view_only/, gitignored, never committed): Google Street View, contributor UC Geospatial, Jul 2026,
viewed 2026-12-10. Files sv_N, sv_link_E, sv_link_E2, sv_Eface, sv_SEface, sv_NW, sv_Wface, sv_SW, sv_SW_trees_h46 (pano URLs,
positions and facts in refs/view_only/SHOTS.md). No free photos found (Commons: nothing relevant; Mapillary/Flickr not tried).
