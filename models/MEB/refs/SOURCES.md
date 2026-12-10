# MEB sources

## Committed photos

| File | URL | Author | Licence | Shows |
|---|---|---|---|---|
| ref1_kv_ne.jpg | https://kartaview.org, photo id 28332540, sequence 123309 (2017-04-19); found via https://api.kartaview.org/2.0/photo/?lat=51.08223&lng=-114.13043&radius=120 and nearby queries, image via cdn.kartaview.org (large thumbnail) | KartaView contributor | CC BY-SA 4.0 (1280x720 downscaled to 768x432) | From the east road NE of the wing, looking S: wing E face, NE stair tower |

## Street View / Mapillary

Checked 2026-12-10: no Street View or Mapillary imagery at the building; nothing added.

## Earlier search

No other committable (CC0 / CC BY / CC BY-SA / PD) exterior photo of MEB was found. Searched: Wikimedia
Commons (text search, Category:University of Calgary and Category:Buildings of the University of
Calgary, geosearch 500 m around the building), Flickr web search, UCalgary facilities / Schulich
pages. The only Commons/Flickr hits titled "Mechanical engineering building, U of C" (under_volcano,
CC BY-SA 2.0, Commons File:Mechanical_engineering_building,_U_of_C_(15375963146).jpg and Flickr
15398969565) are interior atrium shots, not usable for the exterior, and were not kept.

## Footprint

| Data | Source | Licence |
|---|---|---|
| Footprint | OpenStreetMap way/23647433 "Mechanical Engineering Building" | ODbL, (c) OpenStreetMap contributors |
| Floor plans F01-F07, M1 (outline plots in `../refpack/plans/`) | `data/` (University of Calgary) | (c) University of Calgary, derived outlines only |

## View only (`view_only/`, gitignored, never commit)

| File | URL | Author | Licence | Shows |
|---|---|---|---|---|
| view_only/uc_hero.jpg | https://ucalgary.ca/facilities/buildings-grounds/buildings/mechanical-engineering (hero "MEB - L2 exterior 2 Edited 2.jpg") | University of Calgary | All rights reserved | S face, west block, L2 entrance with red portal; from SE, ground |
| view_only/sat_esri.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox 150 m square centred on model (10, 10), bboxSR/imageSR 3857, 1000x1000) | Esri and its providers | View only | Roof layout, penthouse, stepped bar, E lab wing; lean ~0.25 m W per m |
| view_only/kv/kv_*.jpg (31 frames) | KartaView API 2.0 photo search (radius 40-120 m around the building), large thumbnails via cdn.kartaview.org | KartaView contributors | CC BY-SA 4.0, working copies | Only 28332540 shows MEB; the rest show 32 Ave NW, other buildings or trees (GPS/heading often off) |

## Height data

- City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json,
  query `$where=intersects(polygon,'POINT(-114.13043 51.08223)')`), struct_id 1006144, Open Government
  Licence - City of Calgary. Ground and rooftop elevations only (see `../refpack/REFS.md`).

## Searched without result

WebSearch (building name, Petro-Canada building, Research Place, renovation 2018, Flickr), UCalgary
news and Schulich pages: no other exterior photo.
