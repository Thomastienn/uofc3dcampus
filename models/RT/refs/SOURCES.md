# RT (Reeve Theatre) photo and data sources

## Committable (free licence)

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_qyd_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd (Wikimedia Commons) | CC BY 2.5 | Crop 240 x 150 px at offset 820,890 of the 2235 x 1614 original, upscaled 3.2x to 768 x 480. Oblique winter aerial from the S: drum roof outline and round vents, S and W drum faces (older tan cladding), S wing roofs |

## View only (`view_only/`, gitignored, never committed)

| File | URL | Licence | Shows RT? |
|---|---|---|---|
| vo_uc_hero.jpg (no longer on disk) | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-04/Reeve%20Theatre%20%28Dave%20Brown%20photo%29.jpg (hero of https://www.ucalgary.ca/facilities/buildings-grounds/buildings/reeve-theatre) | All rights reserved (UCalgary, photo Dave Brown) | yes: N entrance front, drum N/NE faces, current grey ribbed cladding (used for cmp) |
| vo_sv1.png, vo_sv1b.png | Google Maps photo sphere by UC Geospatial, Jul 2026: https://www.google.com/maps/@51.076371,-114.1304324,3a,90y,260h,95t (and 215h,98t) | Google / UC Geospatial, view only | yes: NE wall, link, drum E facets |
| vo_svn1.png, vo_svn2.png | UC Geospatial photo sphere, Jun 2026: https://www.google.com/maps/@51.076597,-114.1308257,3a,90y,180h,95t (and 150h,105t) | Google / UC Geospatial, view only | yes: N entrance canopy |
| vo_svs1.png, vo_svs.png, vo_svs2.png | UC Geospatial photo sphere, May-Jul 2026: https://www.google.com/maps/@51.0759745,-114.130791,3a,90y,0h,95t (vo_svs, vo_svs2: earlier agent, same sphere area) | Google / UC Geospatial, view only | yes: SW wing, SE wing |
| vo_esri_z20.jpg | Esri World Imagery z20 tiles x 191856-191859, y 350684-350688 (https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/20/{y}/{x}) | Esri, Maxar and contributors, view only | roof check (renders/view_only/cmp_vo_top.jpg) |
| lidar.npz, lidar.png, lidar_heights.txt | NRCan HRDEM 1 m DSM/DTM (2020), via models/_tools/lidar_heights.py | Open Government Licence - Canada | all heights, drum roof planes |
| vo_uc_img.jpg | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2023-06/Reeve-Theatre.jpg | All rights reserved | interior only |
| vo_esri.jpg, vo_esri_wide.jpg (old model, no longer on disk) | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox -114.13145,51.07587,-114.13025,51.07670 and -114.1323,51.0753,-114.1294,51.0773) | Esri, Maxar and contributors, view only | roof: drum top polygon, hatches, base roofs |
| c_UofC-Aerial.JPG | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | CC BY 2.5 | full original of ref1 |
| c_Craigie_Hall.jpg | https://commons.wikimedia.org/wiki/File:University_of_Calgary_Craigie_Hall.jpg | CC BY-SA 4.0 (Jgcab) | no (Craigie Hall only) |
| kv_131271841.jpg, kv_225111611.jpg, kv_34141308.jpg | KartaView photos 131271841, 225111611, 34141308 (https://kartaview.org, via api.kartaview.org/2.0/photo) | CC BY-SA 4.0 | no (roads S and N; RT hidden by trees) |

Searched without finding another exterior photo: Wikimedia Commons full-text ("Reeve Theatre
Calgary", "Craigie Hall Calgary", "University of Calgary Rozsa"), Flickr search page
(?text=reeve theatre calgary: no hits), web search for UCalgary news, arts.ucalgary.ca venue
pages, press and the architect (Hugh McMillan Architect Ltd.). Shared Qyd aerial also used by RC
(models/RC/refs/SOURCES.md).

## Footprint

- OSM way/25619429 "Reeve Theatre" (height=14.5), ODbL, (c) OpenStreetMap contributors.
- OSM way/35961860 (one-storey link to Craigie Hall): only the RT half is modelled. ODbL.

## Height data

- City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
  struct_id 1557110, Open Government Licence - City of Calgary. Ground 1108.32-1108.84 m, rooftop
  1123.31 m (14.5-15.0 m above ground), rooftop point about (-10, 14) in the model frame.
