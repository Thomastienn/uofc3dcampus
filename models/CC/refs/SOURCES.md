# CC sources

No committable (CC0 / CC BY / CC BY-SA / PD) exterior photo of CC was found, so `refs/` holds no
photos. Everything below is in `refs/view_only/` (gitignored) and was used for looking and
measuring only.

## Footprint and heights

- OpenStreetMap way/4976775 (unnamed building; matched to CC by address and footprint size).
  ODbL, (c) OpenStreetMap contributors. Used as the footprint (`refpack/plans/outlines.json`).
- University of Calgary floor plans CC/F01 and CC/FB1 (`data/`), (c) University of Calgary. Only the
  derived outline plots in `refpack/plans/` are committed.
- City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json,
  query `within_circle(polygon, 51.0783533, -114.1245983, 60)`), struct_id 1382987, Open Government
  Licence - City of Calgary. Ground 1106.40-1106.65 m, rooftop 1115.79 m at model (-4.9, 3.0)
  (3TM 114 projected locally): ridge about 9.3 m above ground, over the hipped roof.

- NRCan HRDEM 1 m DSM/DTM (2020), Open Government Licence - Canada, via `models/_tools/lidar_heights.py CC`: flat roofs 4.1 m, 5.5 m patches, top 9.3 m above its datum 1106.59 m asl.
- OSM entrance node (14.9, 0.6) `{"entrance": "yes"}`, ODbL (c) OpenStreetMap contributors, via `osm_doors.py CC`.

## View-only (refs/view_only/, gitignored, never committed)

| File | URL | Author / owner | Licence | Shows |
|---|---|---|---|---|
| vo_esri_sat.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox -12704347.88,6635109.53,-12704236.46,6635220.94, bboxSR/imageSR 3857, 1000x1000 = 70 m square centred on the model origin) | Esri and its providers | Esri terms, view only | Roof: hip roof, 2 barrel-vault skylights, entry gable, flat membrane roofs, playgrounds around |
| vo_fac_frontentry.jpg | https://ucalgary.ca/sites/default/files/styles/ucws_image_desktop/public/2020-06/main-front-entry-facade-1.jpg (page https://ucalgary.ca/child-care/child-care/our-facilities) | University of Calgary / UCCCS | All rights reserved | NNW entry gable with arched portal, NNW walls of the NE wing, hip roof behind |
| vo_news_hero.jpg | https://ucalgary.ca/news/sites/default/files/styles/ucws_news_hero_image_desktop/public/2026-06/v5ve0002-style.jpg (page https://ucalgary.ca/news/home-away-home-children-celebrating-50-years-university-child-care-centre) | University of Calgary Archives | All rights reserved | 1993 opening: entry gable from the north, sign "University Child Care Centre, 450 Campus Place, Imperial Oil Child Care Building" |
| uofc_aerial_full.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | Campus aerial from the SW; CC not identifiable at this resolution (not used) |
| vo_fac.jpg, vo_news002.jpg, vo_news005.jpg, vo_news010.jpg, vo_news_v5ve0000.jpg, vo_news_v8ce0096.jpg, vo_fac_westfront.jpg, vo_fac_playground.jpg | same two UCalgary pages | University of Calgary | All rights reserved | Interiors, people, or the West Campus site (Child Development Centre): not CC, not used |

## Street View (view-only, refs/view_only/sv_*.png, never committed)

Google Street View, (c) Google / UC Geospatial, capture Jun 2026. 7 shots, URLs and facts in `refs/view_only/SHOTS.md`
(entrance A from ~35 m, W wing, S wing). Used for entrance A infill, S red door, W door, brick base, parapets, window
rhythm and trim colour. No free (Commons / Mapillary CC) photo found, so nothing committable was added.

## Searched without a usable result

Wikimedia Commons (full-text and geosearch within 250 m: nothing of CC; Daderot's UCalgary set does
not cover it), KartaView (api.kartaview.org, no photo within 120 m), UCalgary facilities page
(https://ucalgary.ca/facilities/buildings-grounds/buildings/child-care-centre: interior photo only),
The Gauntlet 2016 article (404), UCalgary archives (JS only), web searches for Flickr, YouTube,
news and architect (Goodfellow Savill Goss) pages.
