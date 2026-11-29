# ENE reference sources

Committable (free licence):

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_kv_sw.jpg | https://kartaview.org, photo id 105702077, sequence 552537 (2017-08-24); API https://api.kartaview.org/2.0/photo/?sequenceId=552537, image via cdn.kartaview.org | KartaView contributor | CC BY-SA 4.0 | Full frame downscaled to 768 x 576. From the parking lot W of the south block: CCIT (yellow) at left, Block E north block W face (3 storeys), south block W face with the Schulich logo at right |

View-only material (`view_only/`, gitignored, never committed):

| File | URL | Author | Licence |
|---|---|---|---|
| vo_esri_aerial_ene.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z19 tiles x 95925-95927, y 175332-175336) | Esri, Maxar et al. | Esri terms |
| vo_esri_aerial.jpg (ENC area) | same service | Esri, Maxar et al. | Esri terms |
| vo_dsai_elevations.jpg, vo_dsai_south.jpg, vo_dsai_ext2.jpg, vo_dsai_plan_b.jpg | https://www.archdaily.com/874908/schulich-school-of-engineering-redevelopment-and-expansion-diamond-schmitt-architects-plus-gibbs-gage-architects | Diamond Schmitt Architects / ArchDaily | All rights reserved |
| vo_uc_schulich_2026.jpg | https://ucalgary.ca/news/engineering-talent-pipeline-ever-evolving-facilities-one-ucalgarys-oldest-faculties | University of Calgary | All rights reserved |
| vo_uc_aerial_1983.jpg, vo_uc_roofing_1966.jpg | https://ucalgary.ca/news/engineering-complex-built-block-block | University of Calgary Archives | All rights reserved |

The DSAI, UC and ENC-area Esri files were copied from `models/ENC/refs/view_only/`.
Also looked at, not kept: KartaView 105702079/81/83/87/89 and 105702037-43 (same sequence,
CC BY-SA 4.0, trees or other buildings), GEC Architecture ENF renderings
(https://gecarchitecture.com/work/civil-engineering-wing-redevelopment-university-of-calgary, ENF only),
Commons File:UofC-Aerial.JPG (Qyd, CC BY 2.5; ENE too small to identify reliably).
Heights: City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
struct_id 1557085 covers the whole engineering complex as one structure (ground 1109.0-1115.7 m,
rooftop max 1156.0 m at Block A/ICT side), so it gives no ENE-specific height.

Searched: Wikimedia Commons (full-text: Calgary engineering, CCIT, Solar House), web search
(UCalgary news, Schulich pages, DSAI, GEC, ArchDaily, CBC, Solar Decathlon pages), KartaView API,
other buildings' SOURCES.md (ENC, ENG, CCIT, MS, ERR).

Footprint: OpenStreetMap way/270493221 "Engineering Block E", (c) OpenStreetMap contributors, ODbL.
Floor plans: data/ENE.json (c) University of Calgary; its pages hold no plan geometry and the floors
have no layout placement, so no plan plots exist.
