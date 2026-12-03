# STR_HUT_ES reference pack: Glass house east of Earth Science

Tags: [osm] OpenStreetMap, [city] City of Calgary 3D Buildings, [seen] in a photo or aerial, [inferred] deduced, not seen.

## Identification

OSM building=service, access=private: way/1326192792 (north, 4.5 x 5.9 m) and way/1326192793 (south, 4.5 x 8.0 m), sharing an edge. Street View from the service road shows a steel-framed glass enclosure in front of the Earth Science east facade (OSM puts it 4.5 m east of the ES footprint), mostly behind shrubs. Not a separate building with a name, so kept as a structure.

Recheck 2026-12 (fix_str): Esri z20 shows the glazed frame only over the south way (1326192793); the north way is an open sunken court with concrete walls (no glazing; Street View from the north, May 2023, shows no glass there), so only the south part is modelled. LiDAR (NRCan HRDEM 2020): the glass house floor is 1106.6 m asl, 1.7 m below the road; its roof reads 6.6-7.4 m above that floor. No clipping into ES: the ES model's east face is 3.1 m west of the glass.

## Data

- OpenStreetMap way/1326192792, way/1326192793 (ODbL, (c) OpenStreetMap contributors).
- Footprint: OSM way/1326192793 outer corners (ODbL).

## Photos and aerials (all view-only, in refs/view_only/, never committed)

| File | Source | Author | Licence | Used for |
|---|---|---|---|---|
| vo_gsv_e.jpg | Google Street View, thumbnail of pano 74PYTZ2eneORnAD6szAIug (service road east, 10 m, heading 270, fov 70) | Google | view only | glass walls on a steel frame, glazing top height |
| vo_gsv_e_wide.jpg | same pano, fov 100 | Google | view only | south end, extent behind the shrubs |
| vo_esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (90 m square, 0.12 m/px, OSM outlines drawn in magenta) | Esri, Maxar and contributors | view only | footprint check |

Searched: Google Street View coverage layer (photos fetched as view-only thumbnails), Mapillary web map (no usable imagery found), City of Calgary 3D Buildings (data.calgary.ca cchr-krqg), web search. Mapillary's API needs a key. No free-licence photo was found, so refs/ holds no photo.

## Model

| Item | Value | Source |
|---|---|---|
| Footprint | 4.5 x 7.9 m (south way only) | [osm], [sat] |
| Walls | glass on a steel frame, `glass_pale`, frame line between the two OSM parts | [seen] gsv |
| Kerb | 0.4 m concrete | [inferred] |
| Glazing top | z 5.3 over the viewer terrain at the origin (1113.5 m asl; 6.9 m above the real floor) | [lidar], [seen] gsv 17.6 deg at 9.5 m |
| Roof | low glass gable, ridge z 5.7 along the long axis | [inferred]: rafters seen, pitch not |
| Use (greenhouse) |  | [inferred] |
