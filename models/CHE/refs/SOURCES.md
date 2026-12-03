# CHE (Craigie Hall Block E) photo and data sources

## Committable (free licence)

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_qyd_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd (Wikimedia Commons) | CC BY 2.5 | Crop 240 x 160 px at offset 950,880 of the 2235 x 1614 original, upscaled 3.2x to 768 x 512. Oblique winter aerial from the S. Shows CHE: SW face, main roof, penthouse box, the bridge leaving the S end; CHD W end at right, RT link at left. Blurry. |

## View only (`refs/view_only/`, gitignored, never committed)

| File | URL | Licence | Shows |
|---|---|---|---|
| vo_uc_southcourt.jpg | https://ucalgary.ca/news/sites/default/files/styles/ucws_image_desktop/public/2022-05/South%20courtyard.jpg (in https://ucalgary.ca/news/four-relaxing-campus-green-spaces-you-might-have-missed) | All rights reserved (UCalgary) | University Theatre south courtyard: CHE NE face at left (white precast fins, dark angled bays), CHG curved hall at right. Used for renders/view_only/cmp_vo_uc_southcourt.jpg |
| vo_sv1.jpg, vo_sv1b.jpg, vo_sv1c.jpg, vo_sv1d.jpg, vo_sv1crop.jpg | https://www.google.com/maps/@51.076371,-114.1304324,3a,90y,45h,95t (Google Street View, UC Geospatial, Jul 2026) | Google, all rights reserved | SW face (sawtooth fins, windows, pebble-dash panels, coping) and the glazed RT link. Used for renders/view_only/cmp_vo_sv1*.jpg |
| vo_sv3.jpg, vo_sv3b.jpg, vo_sv3c.jpg | https://www.google.com/maps/@51.0761539,-114.1301745,3a,90y,30h,105t (UC Geospatial, Jul 2026) | Google, all rights reserved | Under the bridge: ribbed soffit, cream columns, S entrance |
| vo_sv6.jpg, vo_sv6b.jpg | https://www.google.com/maps/@51.0761107,-114.1300453,3a,90y,10h,105t (UC Geospatial, Jul 2026) | Google, all rights reserved | Bridge (fascias, glass ribbon) and the CHE SE end (fins, two dark grilles). Used for renders/view_only/cmp_vo_sv6b.jpg |
| esri_z20.jpg, vo_esri.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/20/{y}/{x} (3 x 3 tiles at the centroid) | Esri, Maxar and contributors | Roofs (tan membrane, penthouse, hatches). Used for renders/view_only/cmp_vo_top.jpg |
| lidar.npz, lidar_heights.txt, lidar.png | NRCan HRDEM 1 m DSM/DTM (2020), via models/_tools/lidar_heights.py | Open Government Licence - Canada | All heights (datum 1107.22 m asl) |
| vo_esri_old.jpg (old model, not kept) | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox 90 x 90 m around the CHE centroid) | Esri, Maxar and contributors | Roof: main roof, penthouse box (SW wall in shadow), RT link roof, bridge strip. Roofs lean ~3 m NE. Used for renders/view_only/cmp_vo_esri.jpg |
| wm_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | CC BY 2.5 (Qyd) | Full original of ref1 |
| wm_craigie.jpg | https://commons.wikimedia.org/wiki/File:University_of_Calgary_Craigie_Hall.jpg | CC BY-SA 4.0 (Jgcab) | CHD tower and CHC; no CHE |
| vo_uc_hero.png | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-04/craigie_hall_0.png | All rights reserved | CHD tower and CHC; no CHE |
| vo_heritage_2025.jpg | Heritage Calgary, Craigie Hall June 2025 (Anthony Imbrogno), shared from models/CHC | All rights reserved | CHD/CHC from the N; no CHE |
| vo_uc_rt_hero.jpg | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-04/Reeve%20Theatre%20%28Dave%20Brown%20photo%29.jpg | All rights reserved | Reeve Theatre N front; CHE hidden by trees |
| vo_ucparking_aerial.jpg | https://www.ucalgary.ca/ancillary/sites/default/files/2019-05/find_parking_hero_0.jpg | All rights reserved | Campus aerial; CHE not identifiable |
| vo_uc_minicourt.jpg, vo_uc_fall35.jpg | same UCalgary news article as vo_uc_southcourt | All rights reserved | TFDL and trees; no CHE |

Checked without finding another CHE exterior: Flickr search pages (reeve theatre calgary, university of
calgary craigie, rozsa centre calgary, university of calgary art building) and the fishercmm
"craigie hall" set (https://www.flickr.com/photos/14259302@N07/5858428507 and siblings: CHD tower from
the NE only), Wikimedia Commons full-text search, KartaView (api.kartaview.org: no photo within 100 m), Google Street View in the NE (south) courtyard (no pano),
web searches for UCalgary news, Heritage Calgary and the Craigie Hall facilities page.

## Footprint and heights

- Footprint: UCalgary floor plans CHE/F01, F02, FB1, FP1 placed by data/layout.json (status placed,
  residual 0.03 m), (c) University of Calgary; only the derived outline plots are committed.
- OSM (ODbL, (c) OpenStreetMap contributors), fetched from api.openstreetmap.org/api/0.6/way/<id>/full:
  way/4973053 "Craigie Hall" (cross-check of the NE wall), way/35961860 (one-storey link to Reeve
  Theatre: CHE half modelled), way/1323994778 (building=bridge to the Art Building: CHE half modelled).
- City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
  struct_id 1557113, Open Government Licence - City of Calgary. One structure for all of Craigie Hall:
  ground 1106.89 m at model (28, -16) to 1108.79 m at (-18, 37); rooftop 1138.71 m is the CHD tower,
  so it gives no CHE height. Heights now come from the NRCan LiDAR (above).
