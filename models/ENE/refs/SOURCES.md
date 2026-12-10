# ENE reference sources

Committable (free licence):

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_kv_sw.jpg | https://kartaview.org, photo id 105702077, sequence 552537 (2017-08-24); API https://api.kartaview.org/2.0/photo/?sequenceId=552537, image via cdn.kartaview.org | KartaView contributor | CC BY-SA 4.0 | Full frame downscaled to 768 x 576. From the parking lot W of the south block: CCIT (yellow) at left, Block E north block W face (3 storeys), south block W face with the Schulich logo at right |

View-only material (`view_only/`, gitignored, never committed):

| File | URL | Author | Licence |
|---|---|---|---|
| vo_esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-12705274.44,6635348.32,-12705067.51,6635571.16&bboxSR=3857&imageSR=3857&size=1300,1400 (model x -60..70, y -75..65, 10 px/m) | Esri, Maxar et al. | Esri terms |
| kv_552537_16.jpg, kv_552537_18.jpg, kv_552537_19.jpg | KartaView photo ids 105702075, 105702079, 105702081 (sequence 552537), via https://cdn.kartaview.org | KartaView contributor | CC BY-SA 4.0 (kept view-only, full size) |
| vo_dsai_elevations.jpg, vo_dsai_sections.jpg, vo_dsai_south.jpg, vo_dsai_ext2.jpg, vo_dsai_plan_gf.jpg | https://www.archdaily.com/874908/schulich-school-of-engineering-redevelopment-and-expansion-diamond-schmitt-architects-plus-gibbs-gage-architects (images.adsttc.com large_jpg) | Diamond Schmitt Architects / Ed White, ArchDaily | All rights reserved |
| vo_uc_schulich_2026.jpg, vo_uc_fblock_render.png | https://ucalgary.ca/news/engineering-talent-pipeline-ever-evolving-facilities-one-ucalgarys-oldest-faculties | University of Calgary | All rights reserved |

Reused from neighbours (read-only): models/ENF/refs/ref1_kv_se.jpg (CC BY-SA 4.0) and the END,
ENF, ENG, CCIT glbs for context renders (renders/view_only/ctx_*.png).
Also looked at, not kept: KartaView 105702079/81/83/87/89 and 105702037-43 (same sequence,
CC BY-SA 4.0, trees or other buildings), GEC Architecture ENF renderings
(https://gecarchitecture.com/work/civil-engineering-wing-redevelopment-university-of-calgary, ENF only),
Commons File:UofC-Aerial.JPG (Qyd, CC BY 2.5; ENE too small to identify reliably).
Heights: City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
struct_id 1557085 covers the whole engineering complex as one structure (ground 1109.0-1115.7 m,
rooftop max 1156.0 m at Block A/ICT side), so it gives no ENE-specific height.

Searched: Wikimedia Commons (full-text: Calgary engineering, CCIT, Solar House), web search
(UCalgary news, Schulich pages, DSAI, GEC, ArchDaily, CBC, Solar Decathlon pages), KartaView API,
other buildings' SOURCES.md (ENC, ENG, CCIT, MS, ERR, END, ENF, ENA, ENB).
Second pass: Commons API searches (University of Calgary engineering, Daderot University of Calgary:
only ICT/EEEL/ES/Science sets, no ENE), web search (UCalgary, Schulich, Flickr: no usable hits),
KartaView API around the W lot (only sequence 552537 is near ENE).

Footprint: OpenStreetMap way/270493221 "Engineering Block E", (c) OpenStreetMap contributors, ODbL.
Floor plans: data/ENE.json (c) University of Calgary; its pages hold no plan geometry and the floors
have no layout placement, so no plan plots exist.
Heights: NRCan HRDEM 1 m DSM/DTM (LiDAR Calgary West 2020), Open Government Licence - Canada (north wing roof).

OpenStreetMap entrance nodes (ODbL, (c) OpenStreetMap contributors), read with models/_tools/osm_doors.py: main (-5.9, 3.1) wheelchair=yes; north (-5.8, 37.0); service (-7.5, -53.2). Node ids not kept in data/osm_paths.json.
