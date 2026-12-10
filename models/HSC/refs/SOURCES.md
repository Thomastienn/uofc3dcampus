# HSC reference sources

No committable (CC0 / CC BY / CC BY-SA / public domain) exterior photo of the Health Sciences
Centre was found, so `refs/` holds no photos. See `../refpack/REFS.md` for how each one was used.

## View only (`view_only/`, gitignored, never commit)

| File | URL | Author | Licence |
|---|---|---|---|
| view_only/vo_uc_hero.jpg | https://ucalgary.ca/facilities/buildings-grounds/buildings/health-sciences-centre (hero image `2020-05/FoothillsCampus_011A0170_F.jpg`) | University of Calgary | All rights reserved |
| view_only/kv_34613666.jpg | https://kartaview.org (photo id 34613666, API `https://api.kartaview.org/2.0/photo/?lat=51.0659&lng=-114.134&radius=300`) | KartaView contributor (not named by the API) | KartaView terms (stated as CC BY-SA 4.0); kept view-only because the author is unknown |
| view_only/esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-114.13612,51.06460,-114.13184,51.06730&bboxSR=4326&imageSR=3857&size=1024,1024&format=jpg&f=image | Esri, Maxar and contributors | Esri terms, view only |
| view_only/sv_E.png, sv_E1.png, sv_E9.png, sv_E_wide.png, sv_face9.png, sv_svc.png | Google Street View (URLs in `view_only/SHOTS.md` (main checkout), captured Jul 2026) | UC Geospatial / Google | Google terms, view only, never commit |

Looked at, not kept: other KartaView frames 27738308, 34731431 (same E face), 14599405,
45758906 (NE block, winter); Wikimedia Commons geosearch within 500 m (only
"File:Foothills Medical Center.jpg", CC0, night view of the hospital, HSC not visible);
UCalgary Foothills campus and news hero images (interiors only). UCalgary Digital Collections
(HSC photos by David H. Brown, 2001) and SkyscraperPage threads refused automated requests.
Google Street View metadata endpoint is decommissioned.

View-only refs were re-downloaded for the remodel (hero from the UCalgary page, KartaView 34613666 via
`cdn.kartaview.org` proc image 3840x2160) plus the LiDAR run (`lidar.npz|lidar_heights.txt|lidar.png`).

## Data

| Item | Source | Licence |
|---|---|---|
| Footprint | OpenStreetMap way/487856206 "Health Sciences Centre" | ODbL, (c) OpenStreetMap contributors |
| Neighbours used for orientation | OSM way/487856207 (HMRB), way/176381376 (North Parking Lot 6), way/488003390 (skywalk) | ODbL |
| Floor plans (`../refpack/plans/`, derived outline plots only) | `data/HSC.json`, UCalgary wayfinding plans | (c) University of Calgary |
| Heights | NRCan HRDEM 1 m LiDAR DSM/DTM (2020), `refs/view_only/lidar_heights.txt` | Open Government Licence - Canada |
| Entrance nodes | OSM entrance nodes via `models/_tools/osm_doors.py` (osm_paths.json) | ODbL |
