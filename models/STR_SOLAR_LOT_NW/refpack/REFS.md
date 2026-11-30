# STR_SOLAR_LOT_NW reference pack: Solar-roofed trailer north of CCIT

Tags: [osm] OpenStreetMap, [city] City of Calgary 3D Buildings, [seen] in a photo or aerial, [inferred] deduced, not seen.

## Identification

Not in OSM ([gap]); the inventory asked whether it is a solar array or a canopy. A July 2026 UC Geospatial photo sphere from the lot shows a long white portable trailer (corrugated walls, dark roof edge, entry stair with a rail at the west end); the Esri top view shows its roof: a dark west part (7.8 m) and a 12 x 4 grid of solar panels on the east part (11.9 m). Not in the City 3D Buildings data and unnamed, so it is modelled as a structure.

## Data

- Position: Esri World Imagery, array centre 51.080969, -114.134937.

## Photos and aerials (all view-only, in refs/view_only/, never committed)

| File | Source | Author | Licence | Used for |
|---|---|---|---|---|
| vo_gsv_sw.jpg | Google Maps photo sphere CIABIhCI3wHDcyM7_YWr5fs2R5Gb by UC Geospatial, Jul 2026 (screenshot) | UC Geospatial | view only | trailer walls, dark roof edge, stair rail |
| vo_gsv_sw2.jpg | same photo sphere, heading 58 | UC Geospatial | view only | trailer length and height against the pickup trucks |
| vo_esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (crop, 0.04 m/px after 2x) | Esri, Maxar and contributors | view only | roof: 12 x 4 panel grid, dark west part, size |

Searched: Google Street View coverage layer (photos fetched as view-only thumbnails), Mapillary web map (no usable imagery found), City of Calgary 3D Buildings (data.calgary.ca cchr-krqg), web search. Mapillary's API needs a key. No free-licence photo was found, so refs/ holds no photo.

## Model

| Item | Value | Source |
|---|---|---|
| Trailer | 19.7 x 4.3 m, long axis east-west | [seen] Esri |
| Body | white ribbed metal to 2.9 m on a dark 0.5 m skirt | [seen] gsv |
| Array | 11.9 m on the east part, tilted south 3.05-3.45 m, `glass_blue` x dark grey | [seen] Esri; tilt [inferred]; no PV tile |
| West roof | dark, flat | [seen] Esri |
| Entry landing | 1.6 m square at the west end; rail not modelled | [seen] gsv, simplified |
