# CCIT reference sources

| File | URL | Author | Licence |
|---|---|---|---|
| ref1_qyd_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 (crop 230x150 at +500+360 of the 2235 px original, upscaled 3x to 690x450) |
| ref2_kv_s.jpg | https://kartaview.org, photo id 105702113, sequence 552537 (2017-08-24); API https://api.kartaview.org/2.0/photo/?sequenceId=552537, image via cdn.kartaview.org | KartaView contributor | CC BY-SA 4.0 (full frame downscaled to 768x576). From the parking lot SSW of the wing, ~47 m: S face of the wing |
| ref3_kv_ssw.jpg | same sequence, photo id 105702107 | KartaView contributor | CC BY-SA 4.0 (full frame downscaled to 768x576). Same face from ~80 m S, nearly frontal |

View only (`view_only/`, gitignored, not committed):

| File | Source | Author | Licence |
|---|---|---|---|
| view_only/vo_esri_hr.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox lon -114.1342..-114.1318, lat 51.0796..51.0810, bboxSR/imageSR 3857, 1200x1100) | Esri, Maxar and contributors | Esri terms, view only. Vertical view; roof layout only |
| view_only/kv552537/kv_*.jpg | KartaView sequence 552537, sequence indices 128-135, 201-232 (ids 105701917-105701931, 105702063-105702127) | KartaView contributor | CC BY-SA 4.0, kept as full-size working copies. Used: 201/203 (W face of the glazed strip, from the SW), 205/206 (grey panels and strip windows on the SE corner), 207/209 (the yellow-topped glass block seen beyond the solar house is ENG, not CCIT: ArchDaily photo in models/ENC/refs/view_only/) |

Heights: City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json,
struct_id=1557085), Open Government Licence - City of Calgary. One structure for the whole
engineering complex (ground 1109.0-1115.7 m, rooftop max 1156.0 m at ICT), so it gives no CCIT
height; CCIT heights are photo ratios (refpack/REFS.md).

Searched without a further usable photo: web search (CCIT name, "Calgary Centre for Innovative
Technology", UCalgary archives/news, Schulich, architect), Wikimedia Commons full-text search
("Innovative Technology Calgary", "CCIT Calgary", "University of Calgary engineering building"),
KartaView API near the site (other sequences only pass on the road ~90 m north, trees in the way),
other buildings' SOURCES.md (ENE ref1_kv_sw.jpg is the same sequence; END, ENA, ENC).

Footprint: OpenStreetMap way/270493215 "Calgary Centre for Innovative Technology",
(c) OpenStreetMap contributors, ODbL.

Entrances: OSM entrance nodes via models/_tools/osm_doors.py (osm_paths.json, ODbL), see refpack/REFS.md.
