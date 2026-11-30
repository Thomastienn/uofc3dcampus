# STR_HUT_LOT_NW sources

Searched: Google Street View coverage layer (photos fetched as view-only thumbnails), Mapillary web map (no usable imagery found), City of Calgary 3D Buildings (data.calgary.ca cchr-krqg), web search. Mapillary's API needs a key. No free-licence photo was found, so refs/ holds no photo.

## View-only (refs/view_only/, gitignored, never committed)

| File | Source | Author | Licence | Used for |
|---|---|---|---|---|
| vo_gsv_n.jpg | Google Street View, thumbnail of pano pqZ8l4CmDVPstZzGx1JtYg (32 Ave NW, 47 m north, heading 191, fov 60) | Google | view only | light grey panel cladding on a grid, flat roof, height |
| vo_esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (60 m square, 0.08 m/px) | Esri, Maxar and contributors | view only | footprint, roof |
| vo_google_top.jpg | Google Maps satellite with the Street View layer (screenshot) | Google, Airbus, Maxar | view only | name label, position |

## Data

- City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json), Open Government Licence - City of Calgary: struct_id 1382411, footprint 11.7 x 11.9 m, ground 1110.87-1112.75 m, rooftop 1116.18 m.
- data/terrain.json (NRCan HRDEM): viewer ground 1112.51 m at the origin, so the parapet top is z = 3.67 and the walls run down to z = -1.74.
