# END reference sources

Committable (free licence): none. No CC0 / CC BY / CC BY-SA / PD photo showing Engineering Block D
was found, so `refs/` holds no images.

View-only material (`view_only/`, gitignored, never committed):

| File | URL | Author | Licence | Used for |
|---|---|---|---|---|
| vo_esri_z20.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z20 tiles x 191851-191854, y 350665-350668, mosaic 1024 px, ~0.094 m/px) | Esri, Maxar et al. | Esri terms | footprint check, flat roof, elevator machine room, roof lean (height) |
| vo_uc_aerial_1983.jpg | https://ucalgary.ca/news/engineering-complex-built-block-block | University of Calgary Archives | All rights reserved | N face (piers, 3 storeys) and blank W end wall, from the NNW |
| vo_uc_roofing_1966.jpg, vo_uc_schulich_2026.jpg | same article / https://ucalgary.ca/news/engineering-talent-pipeline-ever-evolving-facilities-one-ucalgarys-oldest-faculties | University of Calgary | All rights reserved | looked at; END not identifiable / hidden |
| vo_dsai_elevations.jpg, vo_dsai_ext2.jpg, vo_dsai_plan_b.jpg, vo_dsai_south.jpg | https://www.archdaily.com/874908/schulich-school-of-engineering-redevelopment-and-expansion-diamond-schmitt-architects-plus-gibbs-gage-architects | Diamond Schmitt Architects / ArchDaily | All rights reserved | plan_b: block layout (D west of C, CCIT west); others do not show END |
| vo_esri_aerial.jpg | see models/ENC/refs/SOURCES.md | Esri, Maxar et al. | Esri terms | not used |
| c_mecheng.jpg | https://commons.wikimedia.org/wiki/File:Mechanical_engineering_building,_U_of_C_(15375963146).jpg | under_volcano | CC BY-SA 2.0 | interior atrium, not END; kept local only |
| kv/*.jpg (file name = photo id) | KartaView photos via https://api.kartaview.org/2.0/photo/?lat=51.0809&lng=-114.1327&radius=150 and sequences 552537, 552555 | KartaView contributors | CC BY-SA 4.0 | all on 32 Ave NW facing along the road; END not visible |

The DSAI, UC and ENC-area Esri files were copied from `models/ENC/refs/view_only/`.

Searched without a usable END photo: web search (UCalgary news, Schulich history, risk-management
evacuation maps, DSAI, ArchDaily, RJC, GEC, parking pages), Wikimedia Commons full-text search
("University of Calgary engineering"), Commons File:UofC-Aerial.JPG (Qyd, CC BY 2.5; END hidden
behind CCIT, see models/CCIT/refs/), KartaView API, other buildings' SOURCES.md (ENA, ENC, ENE,
ENG, CCIT).

Heights: City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json,
struct_id=1557085) lumps the whole engineering complex into one structure: ground 1109.0 m (north,
~60 m N of END) to 1115.7 m (south), rooftop max 1156.0 m (far east). It gives no END height, only
the ground falling to the north.

Footprint: OpenStreetMap way/270493218 "Engineering Block D", (c) OpenStreetMap contributors, ODbL.
Floor plans: data/END.json (c) University of Calgary; only the derived outline plots in
`refpack/plans/` are committed.
