# STR_YARD_FIELDS reference pack: Storage hut between the athletic fields

Tags: [osm] OpenStreetMap, [city] City of Calgary 3D Buildings, [seen] in a photo or aerial, [inferred] deduced, not seen.

## Identification

Not in OSM ([gap]). City 3D Buildings has a 8.8 x 8.2 m structure here with its roof 3.9 m above the ground, and both Esri and Google aerials show a blue-grey flat roof under the trees with a small red-roofed shed on its north side. No Street View, Mapillary or KartaView coverage reaches it, so no ground photo exists.

Recheck 2026-12 (fix_str): an audit called the red shed invented, but Esri z19 and z20 tiles without overlays show a red-orange roof about 6.6 x 1.8-2.5 m at x -1.8..4.8, y 7.4..9.3 (in tree shadow, so easy to miss under an overlay), within ~1 m of the modelled shed. Kept.

## Data

- City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json), Open Government Licence - City of Calgary: struct_id 1382800, ground 1108.76-1108.82 m, rooftop 1112.62 m.
- data/terrain.json: viewer ground 1109.06 m at the origin, so the roof is at z = 3.56.

## Photos and aerials (all view-only, in refs/view_only/, never committed)

| File | Source | Author | Licence | Used for |
|---|---|---|---|---|
| vo_esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (60 m square, 0.08 m/px) | Esri, Maxar and contributors | view only | roof colour, red shed, surroundings |
| vo_esri_top_crop.jpg | crop of the same, 3x | Esri, Maxar and contributors | view only | red shed size and position |
| vo_google_top.jpg | Google Maps satellite (screenshot), no Street View layer here | Google, Airbus, Maxar | view only | second date: grey roof, red shed |

Searched: Google Street View coverage layer (photos fetched as view-only thumbnails), Mapillary web map (no usable imagery found), City of Calgary 3D Buildings (data.calgary.ca cchr-krqg), web search. Mapillary's API needs a key. No free-licence photo was found, so refs/ holds no photo.

## Model

| Item | Value | Source |
|---|---|---|
| Hut footprint and roof | 8.8 x 8.2 m, roof z 3.56 | [city] |
| Roof colour | blue-grey | [seen] aerials |
| Walls | grey ribbed metal | [inferred] |
| Red shed | 6.0 x 2.5 m, 1.4 m north of the hut, gable 2.2/2.8 m, cream walls | position [seen] Esri; heights and walls [inferred] |
| Fence | not modelled | [inferred]: a light rim shows on Esri, not resolvable |
