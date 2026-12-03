# RC (Rozsa Centre) photo sources

Committable (free licence):

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_qyd_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd (Wikimedia Commons) | CC BY 2.5 | Crop 300 x 180 px at offset 730,910 of the 2235 x 1614 original, upscaled 2.5x to 750 x 450. Oblique winter aerial from the S/SSW: S and W faces, hall roof, Craigie Hall theatre at right |
| ref2_kv_229548021.jpg | https://kartaview.org (photo 229548021, sequence 1167447 #1887, 2018-04-19; image via api.kartaview.org/2.0/photo imageProcUrl) | KartaView contributor | CC BY-SA 4.0 | Downscaled 3840x2160 to 768x432. Street frame from the road SW of RC: W pavilion (white cube + pyramid), Great Hall gable behind, grey ribbed building across the road at left (not RC). Used for renders/cmp_ref2_kv_229548021.jpg |

View only (`view_only/`, gitignored, never committed):

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| view_only/vo_uc_aerial_full.jpg, vo1_uc_aerial.jpg (768 x 457) | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-05/120807_Rozsa_Centre_Aerials_Edited_0001.jpg | University of Calgary | All rights reserved | Oblique summer aerial from the W (2012-08). Roofs, NW wing face, pavilion, octagon, S block. Used for renders/view_only/cmp_vo1_uc_aerial.jpg |
| view_only/vo_esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox -114.1323752,51.0759345,-114.1306608,51.0770201, imageSR 3857, 768 px) | Esri, Maxar and contributors | Esri terms, view only | Vertical view, roof check (renders/view_only/cmp_vo_top.jpg) |
| view_only/esri_z20.jpg | Esri World Imagery tiles, zoom 20 | Esri, Maxar and contributors | Esri terms, view only | Roof layout |
| view_only/lidar.npz, lidar.png, lidar_heights.txt | NRCan HRDEM 1 m DSM/DTM (2020) via models/_tools/lidar_heights.py | Natural Resources Canada | Open Government Licence - Canada | Every height and the ground slope |
| (not kept) | KartaView API 2.0 photo search around RC (sequences 975711, 980205, 1122211, 1167447; photos 195468363, 195468293, 223120855) | KartaView contributors | CC BY-SA 4.0 | W/NW side frames looked at by the first model |
| (none saved) | Google Maps Street View around RC (panos tSc4YGchHZbxTpfB3fN9ig, X7qgcMW1S6YOZqYE71uvCA, 6fXDh-xS7COeNE-aDGEwKw, eSGS_4X-xV_IITK9Znt1hg, voSk1vOw5bB4098cmroP3w) | Google | Google terms | Tried 2026-12 with agent-browser: the viewer rendered black (headless and headed); no user photo sphere near RC |
| (none saved) | Google Maps campus layer (indoor map) | Google | Google terms | Entrance markers (NE by the octagon, W link, E link) |

Heights now come from the NRCan LiDAR above. Cross-check (first model): City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
struct_id 1557108, Open Government Licence - City of Calgary. Ground and rooftop elevations only.

Footprint: OpenStreetMap way/4976661 (ODbL). Floor-plan outline plots in `../refpack/plans/` are
derived from University of Calgary plans (© University of Calgary).

Searched without finding a free ground-level exterior photo: Wikimedia Commons (full-text "Rozsa
Centre", Category:University of Calgary and Category:Buildings of the University of Calgary;
no Daderot set for this building), Flickr search pages (only concert interiors), ucalgary.ca
facilities and arts.ucalgary.ca venue pages (interiors plus the aerial above). Second pass (2026-11): web searches ("Rozsa Centre" exterior / entrance / flickr /
architect Culham Pedersen Valentine), Wikimedia Commons file search ("Rozsa", "University of Calgary
Craigie"): no new exterior photo; KartaView gave the W-side frames above.
