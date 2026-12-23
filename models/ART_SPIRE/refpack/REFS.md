# ART_SPIRE reference pack: Spire (the Paperclip)

Tags: [osm] from OpenStreetMap, [seen] in a photo or aerial, [inferred] deduced, not seen.

## Identification

Named in OSM (name=Spire, alt_name=Paperclip, artist_name=Charles R. Boyce). Avenue Calgary and everydaytourist.ca: 1987-88, red steel, about 20 m tall, north entrance of the Olympic Oval.

## OpenStreetMap (ODbL, (c) OpenStreetMap contributors)

node/2762720973: position (base of the tower).

## Photos and aerials (all view-only, in refs/view_only/, never committed)

| File | Source | Author | Licence | Used for |
|---|---|---|---|---|
| vo_spire1.jpg | https://everydaytourist.ca/calgary-visitor-information/2018/5/10/university-of-calgarys-public-art-gets-no-respect | everydaytourist.ca (2018) | All rights reserved (assumed), view only | pipe size, horizontal beam, nested frames from below |
| vo_spire2.jpg | https://everydaytourist.ca/calgary-visitor-information/2018/5/10/university-of-calgarys-public-art-gets-no-respect | everydaytourist.ca (2018) | All rights reserved (assumed), view only | crossing frames; people for scale |
| vo_spire3.jpg | https://everydaytourist.ca/calgary-visitor-information/2018/5/10/university-of-calgarys-public-art-gets-no-respect | everydaytourist.ca (2018) | All rights reserved (assumed), view only | whole silhouette, ladder rungs, two long legs |
| vo_esri_spire.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (50 m square centred on the OSM point, EPSG:3857, 768 px, 0.065 m/px) | Esri, Maxar and contributors | Esri terms, view only | tower footprint, the two long legs and their feet |
| vo_bing_spire.jpg | https://ecn.t*.tiles.virtualearth.net/tiles/a{quadkey}.jpeg (z20 tiles, 36 m crop centred on the OSM point) | Microsoft Bing Maps | Bing terms, view only | tower footprint, the two long legs and their feet |

Searched: Wikimedia Commons geosearch (120 m; only building photos nearby), web search (UCalgary news and art pages, everydaytourist.ca, Avenue Calgary, Waymarking, Herringer Kiss Gallery, the Gauntlet). No Mapillary (needs a key). No free-licence photo of this piece was found, so refs/ holds none.

## Looked at 2026-12-23 (view only, not stored in the repo)

- UC Geospatial, Jun 2026: https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=51.0777446,-114.1350889&heading=327&pitch=20&fov=80 (on the axis, from the S)
- UC Geospatial, Jun 2026: https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=51.0780795,-114.1353019&heading=190&pitch=20&fov=85 (from the N)
- vo_spire2.jpg, vo_spire3.jpg at full size

## Model

| Item | Value | Source |
|---|---|---|
| Layout | five hairpins of one pipe straddle the walk on heading 327 deg and fan out along it; tallest at the north end, its two ends cut off 5 m up; the lowest leans south and reaches 15 m north to the long legs | [seen] all photos |
| Sizes | apex heights 18.4 / 17.7 / 15.4 / 11.8 / 8.2 m; feet at half-spreads 2.95 / 4.65 / 7.2 / 12.9 m | [seen] least-squares fit of about 60 points in four photos (two panos with known position), most within 5 px; about 0.5 m |
| Height | 18.4 m | [seen] same fit; the web says 20 m, LiDAR DSM peaks at 19 m |
| Cross bars | one per hairpin, at 4.9 / 6.2 / 8.2 / 9.7 / 12.4 m | [seen] same fit |
| Pipes | radius 0.21 m, bars 0.17 m | [seen] |
| Colour | signal red paint, `neutral` x (0.86, 0.17, 0.15) | [seen] |

Budget: one mesh, the shared trim material; sizes and triangles in meta.json.
