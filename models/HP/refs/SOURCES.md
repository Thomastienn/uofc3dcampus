# HP sources

## Committable photos (`refs/`)

| File | Source | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_kv_e.jpg | https://kartaview.org/details/162303/ (photo id 29406563, 2017-04-24, 51.074795, -114.138200, heading 283), via https://api.kartaview.org/2.0/photo/ and cdn.kartaview.org | KartaView contributor | CC BY-SA 4.0 | Downscaled to 768x432. South hall, SE corner and E face, from the access road to the E |

## View only (`refs/view_only/`, gitignored, never committed)

| File | Source | Author | Licence | Use |
|---|---|---|---|---|
| vo_uc_hero.jpg, vo_hero768.jpg | https://www.ucalgary.ca/facilities/buildings-grounds/buildings/central-heating-cooling-plant (hero image) | University of Calgary | All rights reserved | Tall hall E face (cogen addition): red base and doors, louvre band, green panels; office strip beyond |
| vo_uc_cogen.jpg | same page, 150825_Cogeneration-Plant-0002.jpg | University of Calgary | All rights reserved | Interior (turbine). Unused for geometry |
| vo_cogen_views.jpg | https://nursing.ucalgary.ca/news/new-u-c-power-plant-will-slash-emissions (2008 renderings, views from SW, SE and N) | University of Calgary | All rights reserved | Design renderings: dark-green box, tall stack at the W side |
| kv_24893513.jpg, kv_29406563.jpg, kv_30416206.jpg, kv_191073779.jpg | KartaView photo ids 24893513 (seq 67116), 29406563 (seq 162303), 30416206 (seq 164081), 191073779 (seq 1119057); found with https://api.kartaview.org/2.0/photo/?lat=51.0750&lng=-114.1387 | KartaView contributors | CC BY-SA 4.0 (kept local at full size; 29406563 is committed as ref1) | South hall E face and SE corner, NE stair. 191073779 shows only the road |
| vo_esri_sat.jpg, vo_esri_sat2k.jpg | Esri World Imagery export, bbox -114.139564,51.074456,-114.137848,51.075541 (and -114.139850,51.074275,-114.137562,51.075722) | Esri, Maxar and partners | Esri terms (view only) | Roof layout, block joints, stack disc and shadow |
| c_cascade_hall.jpg | UCalgary residence page (Cascade Hall) | University of Calgary | All rights reserved | Unused (neighbouring residence, not HP) |

Searched without new results: Wikimedia Commons (full text and geosearch 250 m: no HP photo),
KartaView (all frames within 140 m that face HP; the S road frames show only trees),
Stantec project pages (access denied to scripts).

## LiDAR (view only, `refs/view_only/lidar.*`)

NRCan HRDEM 1 m DSM and DTM (2020), Open Government Licence - Canada, read with `models/_tools/lidar_heights.py HP`.
Roof levels, rooftop plant and the stack position/height come from it (refpack/REFS.md).
The UCalgary hero photo was fetched again (`ucws_hero_cta_tablet`, 768 px) as `refs/view_only/hero768.jpg`.

## Footprint and heights

- OSM way/271935039 (c) OpenStreetMap contributors, ODbL. Model origin = its vertex-mean centroid.
- City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
  struct_id 1401348: ground 1106.83-1107.52 m, rooftop max 1120.35 m (13.3-13.5 m above grade,
  north part). Open Government Licence - City of Calgary. The stack is not in this dataset.
- Floor plans: `data/HP.json` (c) University of Calgary; only derived outline plots are committed
  (`refpack/plans/`).
