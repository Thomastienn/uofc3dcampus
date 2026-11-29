# ENA reference sources

Committable (free licence):

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_jgcab_se.jpg | https://commons.wikimedia.org/wiki/File:Taylor-Institute-east-exterior-schulich.jpg | Jgcab | CC BY-SA 4.0 | Dec 2016, full frame downscaled to 768 px (same file as models/ENG/refs/ref1_jgcab_ti.jpg). Taylor Institute at left; Block A (pale, vertical ribs) at right behind trees, from the SE (~120 m) |

View-only material (`view_only/`, gitignored, never committed):

| File | URL | Author | Licence | Shows ENA? |
|---|---|---|---|---|
| vo_esri_ena.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z19 tiles x 95927-95928, y 175333-175334) | Esri, Maxar et al. | Esri terms | Roof: north wing gravel roof with NE stair box, south block membrane roof, F04 penthouse, mech box; roofs lean ~4-6 m E |
| vo_ad16.jpg, vo_ad1.jpg, vo_dsai_elev4.jpg | https://www.archdaily.com/874908/schulich-school-of-engineering-redevelopment-and-expansion-diamond-schmitt-architects-plus-gibbs-gage-architects | Diamond Schmitt Architects / ArchDaily (Ed White) | All rights reserved | ad16: night view from the S, Block A S face at right of the ENG pavilion (blank cream panels, Schulich gear logo, lower step to the E). ad1: pavilion, ENA not identified. elev4: DSAI elevations (ground falls N) |
| vo_dsai_south.jpg, vo_dsai_ext2.jpg, vo_dsai_elevations.jpg, vo_uc_schulich_2026.jpg, vo_uc_aerial_1983.jpg, vo_uc_roofing_1966.jpg | see models/ENC/refs/SOURCES.md (copied from models/ENC/refs/view_only/) | DSAI / University of Calgary | All rights reserved | dsai_south: ENA W end at the right edge only; the others do not show ENA usefully |
| ref1_jgcab_ti.jpg | copy of the committable ref1 | Jgcab | CC BY-SA 4.0 | |
| cm_UofC_Aerial.JPG | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | Engineering complex too small to read ENA |
| cm_mech_eng.jpg | https://commons.wikimedia.org/wiki/File:Mechanical_engineering_building,_U_of_C_(15375963146).jpg | under_volcano (Flickr) | CC BY-SA 2.0 | Interior/close-up, not ENA |

Also looked at, not kept: Commons File:UC_Solar_Team_with_Schulich.JPG (PD, people, no building),
File:Taylorinstitute.jpg (interior), RJC project page https://www.rjc.ca/project-details/cnrl-engineering-complex.html
(interior photos and the same night view as ad16), KartaView API (photos only on the road N/NE of
ICT and ENC, none facing ENA), ICT Daderot set (models/ICT/refs, ENA not in frame).
dsai.ca refused automated requests (403).

Heights: City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
Open Government Licence - City of Calgary. struct_id 1557085 covers the whole engineering complex
as one structure: ground 1109.01 m (at ~(-53, 95) in this frame, N of ENC) to 1115.68 m (at
(-10, -30), the SW corner of ENA); rooftop 1156.0 m at (62, -36), i.e. the ICT tower. No
ENA-specific roof height.

Searched: Wikimedia Commons (full-text and Category:University of Calgary / Buildings of the
University of Calgary), web search (UCalgary news, archives, facilities, Schulich, DSAI, RJC,
ArchDaily, Flickr), KartaView API, other buildings' SOURCES.md (ENG, ENE, ENC, ICT, TI).

Footprint: OpenStreetMap way/270493217 "Engineering Block A", (c) OpenStreetMap contributors, ODbL.
Floor plans: data/ENA.json (c) University of Calgary; only derived outline plots are committed.
