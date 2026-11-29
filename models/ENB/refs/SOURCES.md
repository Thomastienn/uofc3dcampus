# ENB reference sources

Committable (free licence):

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_kv_e.jpg | https://kartaview.org, photo id 10036851, sequence 24999 (2016-10-13); found via https://api.kartaview.org/2.0/photo/?lat=51.08068&lng=-114.131&radius=100, image via cdn.kartaview.org (large thumbnail) | KartaView contributor | CC BY-SA 4.0 | Downscaled to 768 x 432. E face of Block B from the road to the east: grey metal panels, green glass slots; ICT at left, Block C's gold box at right. The GPS tag (51.080719, -114.130743) is ~15 m off: the photo geometry puts the camera further south |

View-only material (`view_only/`, gitignored, never committed):

| File | URL | Author | Licence |
|---|---|---|---|
| vo_esri_enb.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z19 tiles x 95927-95929, y 175332-175334) | Esri, Maxar et al. | Esri terms |
| kv/*.jpg (10197651, 10036847, 10036848, 10036852, 10198165, 10198166, 145742227, 105706035, 128169255, 179260395, 41060927, 46353819, 51946207, 98949835, 229487235, 167170395) | KartaView API, same query (cdn.kartaview.org thumbnails) | KartaView contributors | CC BY-SA 4.0 (kept view-only: ENB small, blurred or mislocated) |
| cm_UofC_Aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 (ENB too small and blurred to use) |
| vo_uc_roofing_1966.jpg, vo_uc_aerial_1983.jpg | https://ucalgary.ca/news/engineering-complex-built-block-block | University of Calgary Archives | All rights reserved (1966 caption: concrete panelling being installed on Engineering B) |
| vo_uc_expansion_2014.jpg | same page (image-19-explansion-of-schulich.jpg) | University of Calgary | All rights reserved (Block G pit; ENB not identified) |
| vo_uc_schulich_2026.jpg, vo_dsai_south.jpg, vo_dsai_elevations.jpg | copied from models/ENC/refs/view_only/ (see models/ENC/refs/SOURCES.md) | UCalgary / Diamond Schmitt | All rights reserved (no ENB face; DSAI sections cut Block G only) |

Heights: City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json,
`intersects(polygon, 'POINT (-114.1314659 51.0806847)')`), Open Government Licence - City of
Calgary. ENB lies in struct_id 1557085, the whole engineering complex as one structure: ground
1109.01 m (at about (-49, 45) in this frame, NW) to 1115.68 m (at (-5, -80), S); rooftop
1156.01 m at (67, -86), the ICT tower. No ENB-specific height.

Searched: web search (UCalgary news and archives, Schulich, facilities pages, ArchDaily/DSAI,
GEC), Wikimedia Commons (search "University of Calgary Daderot": no engineering-complex photo),
KartaView API (radius search around ENB and the sequences 24999 / 25199 / 942249), other
buildings' refs (ENA, ENC, ENE, ENG, ICT, EEEL, MEB).

Footprint: OpenStreetMap way/270493216 "Engineering Block B", (c) OpenStreetMap contributors, ODbL.
Floor plans: data/ENB.json (c) University of Calgary; only derived outline plots are committed.
