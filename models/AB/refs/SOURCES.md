# AB reference sources

| File | Source | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_aerial_qyd.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | Crop (560 x 380 px at original scale, offset 820,980) of the campus aerial, showing the Art Building and Parkade from the S |

Footprint: OpenStreetMap way/4970205 ("Art Parkade"), (c) OpenStreetMap contributors, ODbL.

Plan outlines in `../refpack/plans/` are derived from University of Calgary floor plans (c) University of Calgary.

Heights: City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
struct_id 1383018, Open Government Licence - City of Calgary. Ground and rooftop elevations only.

## View-only (refs/view_only/, gitignored, never committed)

| File | URL | Licence | Shows AB? |
|---|---|---|---|
| vo_ucparking_aerial.jpg | https://ucalgary.ca/ancillary/parking/parking-permits/find-parking (hero image find_parking_hero_0.jpg) | All rights reserved | yes, aerial from the ESE (used for renders/view_only/cmp_vo_ucparking.jpg) |
| vo_esri_sat.jpg | Esri World Imagery export around 51.0755, -114.1301 | Proprietary | yes, roof |
| kv/kv_*.jpg (17 frames) | KartaView API 2.0 photo search, 400 m around the centroid; CDN URLs in ../work/kvurls.txt | CC BY-SA 4.0 | kv_159695437 partly (NW side through trees); the rest show trees and roads |

Checked, no exterior view: https://archmagazine.ucalgary.ca/in-focus-artist-studios-above-a-parkade/ (interior),
https://arts.ucalgary.ca/news/art-department-entrance-gets-refresh-vibrant-new-mural (interior mural),
https://live-ucalgary.ucalgary.ca/facilities/buildings-grounds/buildings/art (generic campus hero, interior).

Entrances: OSM entrance nodes (c) OpenStreetMap contributors, ODbL; model-frame positions from models/_tools/osm_doors.py
(node ids not looked up: Overpass blocked).
