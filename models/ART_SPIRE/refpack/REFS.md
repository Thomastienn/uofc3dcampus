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

## Model

| Item | Value | Source |
|---|---|---|
| Height | 20 m, kept | [seen] (everydaytourist: 20 m, six storeys). Checked 2026-12: NRCan 1 m LiDAR DSM peaks at 19 m within 3 m of the origin, but spruces stand close by; UC Geospatial Jun 2026 pano 51.0777446,-114.1350889 h327 against walkers near the feet gives about 16 m (camera height unknown). Not clear enough to change. |
| Colour | signal red paint, `neutral` x (0.86, 0.17, 0.15) | [seen] |
| Pipes | radius 0.2 m, 6 sides; rungs 0.12 m | [seen] size against people (spire2) |
| Tower | 4 nested inverted-U frames, apexes 20 / 16 / 12 / 8 m, base half-widths 4.5 / 3.5 / 2.6 / 1.8 m, planes at azimuth 0 / 35 / -30 / 60 deg | silhouette [seen]; plan footprint ~6 x 9 m [seen, aerials]; exact frame count and angles [inferred] |
| Rungs | horizontal bars every 4-5 m | [seen] (spire3) |
| Long legs | from z 7 m on the tower to feet 21.5 m WNW and 19.3 m NNE | [seen] feet on both aerials; attachment height [inferred] |
| Horizontal beam | radius 0.32 m, 5.2 m long, z 6.5 m, E-W | [seen] (spire1); position [inferred] |

Budget: one mesh, the shared trim material; sizes and triangles in meta.json.
