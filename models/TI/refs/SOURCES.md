# TI reference sources

| File | Source | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_east.jpg | https://commons.wikimedia.org/wiki/File:Taylor-Institute-east-exterior-schulich.jpg | Jgcab | CC BY-SA 4.0 | Downscaled to 768 px. NE end at dusk: SE block NE face, NE glass box cantilever |
| ref2_sw.jpg | https://kartaview.org, photo id 21825333, sequence 54613 (2017-03-18); API https://api.kartaview.org/2.0/photo/?sequenceId=54613, image via cdn.kartaview.org | KartaView contributor | CC BY-SA 4.0 | Full frame downscaled to 768x432. SW end from the street ~45 m WSW: box end, wood soffit, NW wing fins, SE block SW face, SE clerestory |
| ref3_sw_near.jpg | https://kartaview.org, photo id 21825334, sequence 54613 (2017-03-18) | KartaView contributor | CC BY-SA 4.0 | Full frame downscaled to 768x432. SW end, closer and more frontal |

Footprint: OpenStreetMap way/539325876 ("Taylor Institute for Teaching and Learning"), (c) OpenStreetMap contributors, ODbL.

Plan outlines in `../refpack/plans/` are derived from University of Calgary floor plans (c) University of Calgary.

Heights (2026 remodel): NRCan HRDEM 1 m LiDAR DSM/DTM (2020), Open Government Licence - Canada, via `models/_tools/lidar_heights.py`; used for every roof height.

Old heights (previous model, superseded by LiDAR): City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
struct_id 2297004 (footprint centroid within 0.1 m of the plan footprint centroid, so it is the 2016 building),
Open Government Licence - City of Calgary. Rooftop 1127.55 m at the NE glass box (u 27.5, n 16.8), ground
1112.44 (SW plaza) to 1113.04 m (NE). Used only for the box top height (14.5 m above the NE ground).

## View-only (refs/view_only/, gitignored, never committed)

| File | URL | Licence | Used for |
|---|---|---|---|
| vo_dsai_north.jpg | https://dsai.ca/wp-content/uploads/Taylor-Institute-exterior-north.jpg | All rights reserved | NW block NW face: window pattern, spine glass above the blocks |
| vo_dsai_west.jpg | https://dsai.ca/wp-content/uploads/Taylor-Institute-west-exterior.jpg | All rights reserved | SW end in sun: panel colour, bronze fins, wood soffit |
| vo_dsai_east2.jpg | https://dsai.ca/wp-content/uploads/Taylor-Institute-east-exterior-schulich-2-1.jpg | All rights reserved | NE cantilever from the N side, NW block NE face |
| vo_dsai_section.jpg | https://dsai.ca/wp-content/uploads/Taylor-Institute-section-1-1.jpg | All rights reserved | Spine section: box soffit ~0.35 of the box top |
| vo_dsai_site.jpg | https://dsai.ca/wp-content/uploads/Taylor-Institute-site-plan-1.jpg | All rights reserved | Roof plan: SE raised roof, verandas |
| vo_arch_2016.jpg | https://www.architectmagazine.com/wp-content/uploads/sites/5/2016/4ec4aed6b7ab4023adef8ca3bf36692f.jpg (page https://www.architectmagazine.com/?p=269638) | All rights reserved | SW end frontal at dusk: sloped wood soffit, SE block with stepped roof |
| vo_earch_1/2/4.jpg | https://www.e-architect.com/wp-content/uploads/2016/04/taylor-institute-d190416-{1,2,4}-768x*.jpg | All rights reserved | SW end (4), interiors (1, 2) |
| vo_wp_1.jpg, vo_wp_2.jpg | https://cdn.mos.cms.futurecdn.net/3gFxdbw3PxVkXWpgAnHZjU-768-80.jpg, .../5Rm7EC5RDWFVgpdJr4zA8g-768-80.jpg (wallpaper.com article) | All rights reserved | interior; unrelated still life |
| vo_cana.jpg | http://cana.ca/get/files/image/galleries/TaylorInstitute-382_NoYellow.jpg | All rights reserved | SW end frontal (same view as vo_arch_2016) |
| kv/kv_218253{33..38}.jpg | KartaView sequence 54613, indices 3548-3553 | CC BY-SA 4.0 | full-size working copies of ref2/ref3; 35-38 do not show TI |
| vo_esri_sat.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox -114.1321303,51.0784773,-114.1304163,51.0795633, imageSR 3857, 800 px) | Esri terms | Roof layout; lean-corrected grid overlays in ../renders/view_only/ |
| vo_esri_z20.png | Esri World Imagery tiles, zoom 20 (https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}), resampled to the model frame | Esri terms | Roof layout, skylight, penthouse (2026 remodel) |
| lidar.npz, lidar.png, lidar_heights.txt | NRCan HRDEM 1 m (2020) | OGL - Canada | Roof heights |
| sv/sv_sw_2024.png | Google Street View, Google car pano KzuBZvULNr72i0_qS8EogQ, Jun 2024 | Google terms | SW end; sv_sw camera |
| sv/sv_n_2026.png | Google Maps photo sphere by UC Geospatial, pano CIABIhDoIi_lJqKeiB83odgkNUtE, Jun 2026 | Google terms | NW face windows and panel shades |
| sv/sv_w_2026.png | Google Maps photo sphere by UC Geospatial, pano CIABIhDO3pjuwqEDeRYKbXcEZrGy, Jun 2026 | Google terms | NW wing fins, NW block SW face |
| sv/sv_se_2026.png | Google Maps photo sphere by UC Geospatial, pano CIABIhAXAYtNtw4zrHioSwgheOlh, Jun 2026 | Google terms | SE face (through trees) |
| sv/sv_ne_entry_2019.png | Google Maps photo sphere by Choose UCalgary, pano CIHM0ogKEICAgICUjJ_N0AE, Jul 2019 | Google terms | NE entrance, NW block NE face |
