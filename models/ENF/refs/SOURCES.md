# ENF reference sources

Committable (free licence): none. No free-licence photo of Engineering Block F was found.

View-only material (`view_only/`, gitignored, never committed):

| File | URL | Author | Licence | Shows ENF? |
|---|---|---|---|---|
| vo_esri_enf.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox -114.1334517,51.078894,-114.1317377,51.07998, 1000 x 1000) | Esri, Maxar et al. | Esri terms | yes, roof (off-nadir, roofs lean east) |
| vo_gec_202200810_final_cam_01_WARM_LIGHT_*.jpg, vo_gec_202200810_final_cam_02_ORTHO_FALL_*.jpg, vo_gec_Civil_Engineering_Wing_*.jpg, vo_gec_LP_437365_B_*.jpg | https://gecarchitecture.com/work/civil-engineering-wing-redevelopment-university-of-calgary (images on s3.ca-central-1.amazonaws.com/gecarchitecture/uploads/medium_*) | GEC Architecture | All rights reserved | renderings of the proposed re-clad (SW view, south elevation) and an interior; massing only |
| vo_uc_F-Block-Rendering-1.png | https://ucalgary.ca/news/engineering-talent-pipeline-ever-evolving-facilities-one-ucalgarys-oldest-faculties | University of Calgary | All rights reserved | same proposal rendering |
| vo_uc_image-19-explansion-of-schulich.jpg, vo_uc_image-20-aerial_view.jpg | https://ucalgary.ca/news/engineering-complex-built-block-block | University of Calgary | All rights reserved | no (ENG pit looking N; 1983 aerial, ENF not identifiable) |
| vo_uc_schulich_2026.jpg, vo_dsai_south.jpg, vo_uc_aerial_1983.jpg, vo_dsai_elevations.jpg | copied from models/ENC/refs/view_only/ (UCalgary news, ArchDaily / Diamond Schmitt) | various | All rights reserved | no (ENE, ENG) |
| vo_uc_v7ie0004_1.jpg, vo_uc_v9qe0000_0.jpg | ucalgary.ca/news/sites/default/files/2026-07, 2026-08 | University of Calgary | All rights reserved | no |

Also looked at, not kept (in the gitignored `work/` dir): KartaView photos near ENF
(api.kartaview.org/2.0/photo, CC BY-SA 4.0): sequence 552537 ids 105702043-053 and 105702079-089
(lot W of ENF and the road S of it; ENF hidden by spruces), ids 12149256, 21825339, 163863161,
173110151, 173689241, 179260301, 180181325, 195513417, 203469861, 208484207, 215033639, 223126607,
225110315, 229487127, 51943518 (road S of ENF, facing W/E, ENF behind trees). Wikimedia Commons:
"Mechanical engineering building, U of C (15375963146).jpg" (CC BY-SA 2.0, interior atrium),
geosearch within 300 m (UCalgaryTFDL.jpg, University of Calgary Campus.jpg, "Calgary, Canada April
2022 - University of Calgary" and "... 12": other buildings). ENE's committed ref1_kv_sw.jpg
(KartaView 105702077) stops just N of ENF.

Searched: web search (UCalgary news, GEC, ConstructConnect, ArchDaily, Schulich pages), Commons
full-text and geosearch, KartaView API, neighbours' SOURCES.md (ENE, ENC, ST).

Heights: City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
struct_id 1557085 is the whole engineering complex (ground 1109.0-1115.7 m, rooftop max 1156.0 m at
about x +146, y +53 in the ENF frame, i.e. the ENA/ICT side), so it gives no ENF height.

Footprint: OpenStreetMap way/270493220 "Engineering Block F", (c) OpenStreetMap contributors, ODbL.
Floor plans: data/ENF.json (c) University of Calgary; only derived outline plots are in refpack/plans/.
