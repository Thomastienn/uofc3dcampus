# ART_OLYMPIC_ARCH reference pack: Olympic Arch (TransCanada PipeLines Arch)

Tags: [osm] from OpenStreetMap, [seen] in a photo or aerial, [inferred] deduced, not seen.

## Identification

The unnamed artwork area is the pad under a rust-brown plate arch on both aerials, in front of the Kinesiology complex. everydaytourist.ca: Olympic Arch, Colette Whiten, Paul Kipps and Jack Diamond, 1988, a bowed steel plate lifted by four life-size bronze figures, in front of the Physical Education complex.

## OpenStreetMap (ODbL, (c) OpenStreetMap contributors)

way/1303614748: pad outline 9.9 x 5.85 m (tourism=artwork, no name); origin = its vertex-mean centroid.

## Photos and aerials (all view-only, in refs/view_only/, never committed)

| File | Source | Author | Licence | Used for |
|---|---|---|---|---|
| vo_arch1.jpg | https://everydaytourist.ca/calgary-visitor-information/2018/5/10/university-of-calgarys-public-art-gets-no-respect | everydaytourist.ca (2018) | All rights reserved (assumed), view only | arch profile, plate, the figures, people for scale |
| vo_esri_way748.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (50 m square centred on the OSM point, EPSG:3857, 768 px, 0.065 m/px) | Esri, Maxar and contributors | Esri terms, view only | arch spans N-S along the pad, plate 4.3-4.7 m wide across, rust brown |
| vo_bing_way748.jpg | https://ecn.t*.tiles.virtualearth.net/tiles/a{quadkey}.jpeg (z20 tiles, 36 m crop centred on the OSM point) | Microsoft Bing Maps | Bing terms, view only | arch spans N-S along the pad, plate 4.3-4.7 m wide across, rust brown |

Street View 2014 (view only, not stored): panos 51.0773288,-114.1316692 heading 290 and 51.0773979,-114.1322804 heading 101; render `renders/sv2014.png` matches the first.

Searched: Wikimedia Commons geosearch (120 m; only building photos nearby), web search (UCalgary news and art pages, everydaytourist.ca, Avenue Calgary, Waymarking, Herringer Kiss Gallery, the Gauntlet). No Mapillary (needs a key). No free-licence photo of this piece was found, so refs/ holds none.

## Model (reworked 2026-12-23)

| Item | Value | Source |
|---|---|---|
| Pads | two low concrete pads, one under each foot, 3 m along x 5.84 m across | [seen] SV 2014 |
| Arch | feet +-3.0 m along the pad, apex 4.5 m, round crown and straight splayed legs; the lower edges hang 0.45 m above the pads, in the figures' hands | [seen]; 0.45 m scaled from the figures |
| Plate | 4.0 m wide, 0.06 m thick, weathering steel `neutral` x (0.42, 0.29, 0.23) | width [seen] aerials; thickness [inferred] |
| Figures | four life-size at the south foot, from its east edge: folded over with the back to the plate and hands behind the knees at the edge; sitting back against the plate, arms down to the edge; pushing with both palms; stooped, one palm on the plate and one hand under the edge | [seen] art guide photo |
| Figures, north foot | the same four turned round; the photo shows only their feet | count [seen], poses [inferred] |
| Bronze | dark green patina, `grey_mid` x (0.64, 0.77, 0.69) | [seen] |

Photos used, all view only, saved outside the repo in `local/objects/refs/art-b/`:
- https://www.calgarypublicartguide.com/works/olympic-arch (seen 2026-12-23): south foot with its four figures; it stood at the Athletes' Village in 1988, back on campus in 1991
- https://everydaytourist.ca/calgary-visitor-information/2018/5/10/university-of-calgarys-public-art-gets-no-respect (2018 photos, seen 2026-12-23): the arch from the front, three figures close up

Budget: one mesh, the shared trim material; sizes and triangles in meta.json.
