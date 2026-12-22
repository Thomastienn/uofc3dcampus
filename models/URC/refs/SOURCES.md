# URC reference photos

No committable (CC0 / CC BY / CC BY-SA / public domain) photo of this building was found.
Searched: Wikimedia Commons (text search, Category:Buildings of the University of Calgary,
geosearch 500 m round the centroid), Openverse (blocked by a bot check), Flickr via web search,
UCalgary research/energy/news pages (URC, GRI, Alberta Sulphur Research), UCalgary digital
collections via web search, CANA (contractor) project page, KartaView (api.kartaview.org,
photos within 250 m: the nearby frames on Research Way and 33 St NW face along the roads and do
not show the building; downloads deleted).

View only (`view_only/`, gitignored, never committed):

| File | Source | Author | Licence |
|------|--------|--------|---------|
| view_only/vo_cana_15-0001.jpg | https://cana.ca/news-details/Esso-Research-Centre (galleries/15-0001.jpg) | CANA Construction | All rights reserved, view only |
| view_only/vo_cana_14-0001.jpg | same page, galleries/14-0001.jpg | CANA Construction | All rights reserved, view only |
| view_only/vo_esri_sat.jpg | Esri World Imagery tiles z18 (server.arcgisonline.com) | Esri and its providers | All rights reserved, view only |
| view_only/vo_pdf4.pdf | https://www.ucalgary.ca/sites/default/files/teams/157/Research%20Park%2020200610.pdf | University of Calgary | (c) University of Calgary, view only |
| ../work/tiles/19_*.jpg (gitignored work dir) | Esri World Imagery tiles z19, https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/{y}/{x} | Esri and its providers | All rights reserved, view only |
| ../work/tiles/b19_*.jpg, ../renders/view_only/vo_bing_top.jpg | Bing Maps aerial tiles z19, https://ecn.t1.tiles.virtualearth.net/tiles/a{quadkey}.jpeg?g=1 | Microsoft and its providers | All rights reserved, view only |

Heights: City of Calgary Open Data, "3D Buildings - Citywide"
(https://data.calgary.ca/resource/cchr-krqg.json, `within_circle(polygon, 51.0849647, -114.1359765, 110)`),
struct_id 1377257 (and 1376839, a separate outbuilding), Open Government Licence - City of Calgary.
Ground and rooftop elevations only; 3TM (EPSG:3776) points converted to the model frame.

Footprint: OpenStreetMap way/23647430, (c) OpenStreetMap contributors, ODbL.
Floor plans: (c) University of Calgary; only the derived outline plots in `../refpack/plans/` are committed.

Height data added in the archkit remodel: NRCan HRDEM 1 m LiDAR DSM/DTM (2020, Open Government Licence - Canada),
read with `models/_tools/lidar_heights.py URC` (datum 1107.92 m asl; derived rasters stay in the gitignored
`view_only/`). The CANA photos were re-saved to `view_only/` (gitignored, not committed).

Remodel of 2026-12-21 (view only, not committed): Google Street View, image capture Jul 2026, (c) Google, panos in `view_only/SHOTS.md`;
City of Calgary aerial "Pictometry_Calgary_Web_2026" (EagleView, 16-18 Sep 2026).
