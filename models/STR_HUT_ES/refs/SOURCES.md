# STR_HUT_ES sources

Searched: Google Street View coverage layer (photos fetched as view-only thumbnails), Mapillary web map (no usable imagery found), City of Calgary 3D Buildings (data.calgary.ca cchr-krqg), web search. Mapillary's API needs a key. No free-licence photo was found, so refs/ holds no photo.

## View-only (refs/view_only/, gitignored, never committed)

| File | Source | Author | Licence | Used for |
|---|---|---|---|---|
| vo_gsv_e.jpg | Google Street View, thumbnail of pano 74PYTZ2eneORnAD6szAIug (service road east, 10 m, heading 270, fov 70) | Google | view only | glass walls on a steel frame, glazing top height |
| vo_gsv_e_wide.jpg | same pano, fov 100 | Google | view only | south end, extent behind the shrubs |
| vo_esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (90 m square, 0.12 m/px, OSM outlines drawn in magenta) | Esri, Maxar and contributors | view only | footprint check |

## Data

- OpenStreetMap way/1326192792, way/1326192793 (ODbL, (c) OpenStreetMap contributors).
- Footprint: OSM way/1326192793 outer corners (ODbL).
