# PP (Physical Plant) reference sources

## Committable photos (refs/)

Both are KartaView street-level frames, licensed CC BY-SA 4.0 (KartaView terms: all uploaded
imagery is CC BY-SA 4.0). Downscaled to 768 x 432, EXIF stripped, otherwise unchanged. The cmp
images made from them (`renders/cmp_ref1_n.jpg`, `renders/cmp_ref2_nw.jpg`) are adaptations and
carry the same licence.

| File | URL | Author | Licence |
|---|---|---|---|
| ref1_n.jpg | https://kartaview.org/details/963801/ (photo id 158269295, 2017-11-06, 51.075612, -114.142752) | KartaView user tnavosvclient20 | CC BY-SA 4.0 |
| ref2_nw.jpg | https://kartaview.org/details/1138789/ (photo id 215033471, 2018-03-20, 51.075377, -114.144842) | KartaView user tnavosvclient20 | CC BY-SA 4.0 |

Searched without finding a free photo: Wikimedia Commons (full-text, geosearch 500 m, UCalgary
categories), Flickr web search, ucalgary.ca facilities, finance/distribution-services and news
pages, archives "Built History", general web search (building name, address, departments,
loading dock / lot L56). No architect or contractor project page was found for this 1960s building.

## Heights

- City of Calgary Open Data, "3D Buildings - Citywide" (dataset cchr-krqg), struct_id 1401353:
  rooftop_elev 1123.28 m, ground min 1111.40 m, ground max 1115.41 m (LiDAR 2012-2018).
  Open Government Licence - City of Calgary (attribution). Used as numbers only.

## Footprint

- OSM way/25619408 "University of Calgary Physical Plant", (c) OpenStreetMap contributors, ODbL.
  Used as the model frame (origin = vertex-mean centroid). Its tags (2 levels, height 6) are
  superseded by the LiDAR heights above.

## View-only (refs/view_only/, gitignored, never committed)

| File | URL | Author | Licence |
|---|---|---|---|
| view_only/ucal_hero.jpg | https://ucalgary.ca/facilities/buildings-grounds/buildings/physical-plant (hero image "171020_Supply-Chain-Management-026") | University of Calgary | all rights reserved |
| view_only/vo_esri_aerial.jpg | Esri World Imagery export, bbox -114.14428,51.07446,-114.14227,51.07572 | Esri and its providers | view-only (terms of use) |
| view_only/kv/*.jpg, view_only/kvfull/*.jpg | KartaView frames found through https://api.kartaview.org/2.0/photo/?lat=51.07509&lng=-114.14328&radius=300 and sequences 963801, 965363, 969873, 895393, 1138789, 1167447, 932609 (file name = photo id) | KartaView users | CC BY-SA 4.0 (kept local: unused, or trees hide the building) |

## Remodel additions

- OSM entrance nodes (staircase, two exits) read from the local osm_paths data through
  `models/_tools/osm_doors.py PP`; (c) OpenStreetMap contributors, ODbL.
