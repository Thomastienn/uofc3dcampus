# STR_YARD_FIELDS sources

Searched: Google Street View coverage layer (photos fetched as view-only thumbnails), Mapillary web map (no usable imagery found), City of Calgary 3D Buildings (data.calgary.ca cchr-krqg), web search. Mapillary's API needs a key. No free-licence photo was found, so refs/ holds no photo.

## View-only (refs/view_only/, gitignored, never committed)

| File | Source | Author | Licence | Used for |
|---|---|---|---|---|
| vo_esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (60 m square, 0.08 m/px) | Esri, Maxar and contributors | view only | roof colour, red shed, surroundings |
| vo_esri_top_crop.jpg | crop of the same, 3x | Esri, Maxar and contributors | view only | red shed size and position |
| vo_google_top.jpg | Google Maps satellite (screenshot), no Street View layer here | Google, Airbus, Maxar | view only | second date: grey roof, red shed |

## Data

- City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json), Open Government Licence - City of Calgary: struct_id 1382800, ground 1108.76-1108.82 m, rooftop 1112.62 m.
- data/terrain.json: viewer ground 1109.06 m at the origin, so the roof is at z = 3.56.
