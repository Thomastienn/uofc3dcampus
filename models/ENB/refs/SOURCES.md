# ENB reference sources

Committable (free licence):

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_kv_e.jpg | https://kartaview.org, photo id 10036851, sequence 24999 (2016-10-13); found via https://api.kartaview.org/2.0/photo/?lat=51.08068&lng=-114.131&radius=100, image via cdn.kartaview.org (large thumbnail) | KartaView contributor | CC BY-SA 4.0 | Downscaled to 768 x 432. E face of Block B from the road to the east: grey metal panels, green glass slots; ICT at left, Block C's gold box at right. The GPS tag (51.080719, -114.130743) is ~15 m off: the photo geometry puts the camera further south |

View-only material (`view_only/`, gitignored, never committed). The first pass's files were
deleted after its commit; this pass downloaded:

| File | URL | Author | Licence |
|---|---|---|---|
| vo_esri_top.jpg, vo_esri_wide.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bboxSR/imageSR 3857; top: 80 m square, wide: 200 m square, centred on the model origin) | Esri, Maxar et al. | Esri terms |
| kv/*.jpg (file name = photo id: 10036851, 10197651, 23927662, 31423225, 34139865, 50876548, 99849603, 131272021, 145742229, 152570861, 169640837, 173165595, 179325407, 195513535, 23927660, 34139863, 10197649, 195513531, 173165609, 23927659) | https://api.kartaview.org/2.0/photo/?lat=51.08086&lng=-114.13111&radius=60 (and radius-70 queries at 51.08113/-114.13090, 51.08140/-114.13110, 51.08100/-114.13060, 51.08095/-114.13140), images via the imageProcUrl field (cdn.kartaview.org, full resolution) | KartaView contributors | CC BY-SA 4.0 (kept view-only: same E face as ref1, N face not visible) |
| uc_fac_003.jpg, uc_fac_011.jpg | https://www.ucalgary.ca/facilities/buildings-grounds/buildings/canadian-natural-resources-engineering-complex (161114_EDIT_Schulich-CNRL-Building-003.jpg, 170303_CNRL_Building-011.jpg) | University of Calgary | All rights reserved (003: probable ENB N face; 011: interior) |
| uc_schulich_2026.jpg | https://ucalgary.ca/news/engineering-talent-pipeline-ever-evolving-facilities-one-ucalgarys-oldest-faculties (schulich-1_1.jpg) | University of Calgary | All rights reserved (cream block with the Schulich logo; no ENB face identified) |
| uc_aerial_2019.jpg | https://ucalgary.ca/news/engineering-complex-built-block-block (image-20-aerial_view.jpg, an archive aerial from the north) | University of Calgary Archives | All rights reserved (3-storey blocks with diagonal precast pilasters; blocks not identified with confidence) |
| ad_dwg_1..7.jpg | https://www.archdaily.com/874908/schulich-school-of-engineering-redevelopment-and-expansion-diamond-schmitt-architects-plus-gibbs-gage-architects (Schulich_presentation_dwgs-DRAFT_reduced_1..7) | Diamond Schmitt Architects / ArchDaily | All rights reserved (plans place the N lecture theatre and plaza N of ENB; elevations show Block G only) |

Comparison images from these photos are in `renders/view_only/` (not committed).

Heights: City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json,
`intersects(polygon, 'POINT (-114.1314659 51.0806847)')`), Open Government Licence - City of
Calgary. ENB lies in struct_id 1557085, the whole engineering complex as one structure: ground
1109.01 m (at about (-49, 45) in this frame, NW) to 1115.68 m (at (-5, -80), S); rooftop
1156.01 m at (67, -86), the ICT tower. No ENB-specific height.

Searched: web search (UCalgary news and archives, Schulich, facilities pages, ArchDaily/DSAI,
GEC, Gauntlet, Bird, LEED page; second pass: "Engineering Block B" exterior, CNRL main entrance), Wikimedia Commons (search "University of Calgary Daderot": no engineering-complex photo),
KartaView API (radius search around ENB and the sequences 24999 / 25199 / 942249), other
buildings' refs (ENA, ENC, ENE, ENG, ICT, EEEL, MEB).

Footprint: OpenStreetMap way/270493216 "Engineering Block B", (c) OpenStreetMap contributors, ODbL.
Floor plans: data/ENB.json (c) University of Calgary; only derived outline plots are committed.
