# CHG (Craigie Hall Block G, University Theatre) photo and data sources

Craigie Hall is one complex split into blocks C, D, E, F and G. Block G is the University
Theatre (1966, about 500 seats, no fly tower): the fan-shaped hall on the N side of the complex,
facing the TFDL plaza to the NE, with a link to CHF at its SW corner. This file lists every
Craigie Hall photo found, so sibling-block agents can reuse it.

## Committable (free licence, in `refs/`)

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_qyd_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd (Wikimedia Commons) | CC BY 2.5 | Crop 300 x 190 px at offset 920,770 of the 2235 x 1614 original, upscaled 2.5x to 750 x 475. Oblique winter aerial from the SSW. Shows CHG: semicircular hall roof, stage box E of it, lit SE face, W link to CHF; CHF wing at lower left. Blurry. |

## View only (`view_only/`, gitignored, never committed)

| File | URL | Licence | Craigie Hall blocks / faces shown |
|---|---|---|---|
| vo_flickr_2400495490.jpg | https://www.flickr.com/photos/22183993@N00/2400495490 ("From Craigie Hall", dbo789, 2008; image live.staticflickr.com/..._b.jpg) | All rights reserved | **CHG** from an upper window of the CHD tower, looking NNW: SE face of the stage box (board-formed grey concrete, loading door), CHG roofs, lower roofs with sloped fascias to the W (CHG lobby / CHF). TFDL site empty (2008). Used for a cmp. |
| vo_flickr_2400495494.jpg | https://www.flickr.com/photos/50054460@N00/2400495494 (veritate) | All rights reserved | View from Craigie Hall toward Science / Admin buildings; MacKimmie Library Block in front. No CHG face. |
| vo_flickr_5858426605.jpg | https://www.flickr.com/photos/14259302@N07/5858426605 ("craigie hall", fishercmm) | All rights reserved | From the TFDL plaza: TFDL mesh at left, at right a blank grey concrete wall with a chamfered corner, probably the CHG NE / N face. Uncertain. |
| vo_flickr_5858424313.jpg | https://www.flickr.com/photos/14259302@N07/5858424313 (fishercmm) | All rights reserved | Craigie Hall precast block with dark vertical fins (block not identified, likely CHD/CHE). |
| vo_uc_hero.png | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-04/craigie_hall_0.png (hero of https://www.ucalgary.ca/facilities/buildings-grounds/buildings/craigie-hall) | All rights reserved (UCalgary) | CHD tower (6 storeys, fluted cream precast, glass stair slot) and a lower cream block with vertical pilasters and punched windows (CHC or CHE). No CHG. |
| vo_heritage_2025.jpg | https://calgaryheritage.org/wp/wp-content/uploads/2025/09/Craigie-Hall-2940-University-Way-NW-Calgary-June-2025-Anthony-Imbrogno-1024x682.jpg (page https://calgaryheritage.org/wp/celebrating-calgary-150-booms-and-busts-part-two/) | All rights reserved (Anthony Imbrogno) | CHD tower from the street, lower cream block, "Craigie Hall" entrance canopy at right. No CHG. |
| c_Craigie_Hall.jpg | https://commons.wikimedia.org/wiki/File:University_of_Calgary_Craigie_Hall.jpg | CC BY-SA 4.0 (Jgcab) | CHD tower and a lower cream block at its foot (committable for CHD / CHE). No CHG. |
| c_UofC-Aerial.JPG | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | CC BY 2.5 (Qyd) | Full original of ref1; also shows CHC-CHF roofs and the CHD tower. Free, reusable by every Craigie block. |
| kv_14600285.jpg | KartaView photo 14600285 (https://kartaview.org; image via api.kartaview.org/2.0/photo, imageProcUrl) | CC BY-SA 4.0 | From NE of CHG near TFDL, heading 222: pedestrian bridge, behind it a building with vertical fins (probably MacKimmie / MFH, possibly CHG NE face). Not used. |
| kv_131274759.jpg | KartaView 131274759 | CC BY-SA 4.0 | Same bridge, close; no clear CHG face. |
| kv_131271781.jpg, kv_201559009.jpg | KartaView 131271781, 201559009 | CC BY-SA 4.0 | Roads W of CHF; Craigie Hall hidden by trees. |
| vo_esri.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox -114.130854,51.076642,-114.129568,51.077452, 768 px, 90 x 90 m) | Esri, Maxar and contributors, view only | CHG roof: semicircular hall roof (curved edge W/SW), higher roof plane along the NE side with a parapet line, lower roofs of the link to CHF. Used for a cmp. |

Also shared by neighbours: RT and RC use crops of the same Qyd aerial (models/RT/refs/SOURCES.md,
models/RC/refs/SOURCES.md). TFDL's photos (models/TFDL/refs/) do not show CHG.

Searched without finding more: Wikimedia Commons full-text ("Craigie Hall Calgary", "University
Theatre Calgary", "University of Calgary Craigie", Daderot's UCalgary set DSC00129-00189: no
Craigie Hall frame), Flickr search pages (?text=craigie hall calgary, ?text=university theatre
calgary: buses, interiors, events), ucalgary.ca Craigie Hall and history pages, arts.ucalgary.ca
University Theatre rental page (interiors and portraits only), web search for news, architect and
contractor pages.

## Footprint

- Plan outline: `data/CHG.json` floor 01 placed by `data/layout.json` (status placed, residual
  0.028 m). UCalgary floor plans (c) University of Calgary; only the derived plots in
  `refpack/plans/` are committed.
- Cross-check: OSM way/4976659 "University Theatre" (building=yes, building:levels=2,
  height=11.5), (c) OpenStreetMap contributors, ODbL. Fetched with one Overpass request.
  Plan/OSM overlap 1495 m2 of 1550 / 1646 m2 (IoU about 0.88). OSM way/4973053 "Craigie Hall"
  (the other blocks) stays 0.24 m away from the CHG plan outline.

## Height data

- City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
  struct_id 1557112, Open Government Licence - City of Calgary. Ground 1108.27 m (SE corner) to
  1109.30 m (N tip); rooftop 1120.87 m, rooftop point at the SE corner, about (29, -17) in the
  model frame.
- University Theatre technical sheet (https://arts.ucalgary.ca/sites/default/files/teams/67/UT%20Technical%20Information.pdf,
  via web search): no fly tower, batten height 22 ft.

## Added for the archkit remodel (Dec 2026)

All view only, in `view_only/` (gitignored), credited here.

| File | Source | Licence | Shows |
|---|---|---|---|
| vo_sv_n_170.png, vo_sv_n_160z.png, vo_sv_n_220.png | Google Street View pano CIHM0ogKEICAgICUzMTz1AE (user-contributed "Choose UCalgary", Jul 2019), via Google Maps | Google, view only | CHG N arm NW face (blank board-formed concrete, coping), hall W face with flared fascia behind trees |
| vo_sv_nickle_interior.png | Google Street View pano "Nickle Galleries" (Robin, May 2022) | Google, view only | Inside TFDL: finned board-formed concrete wall, probably CHG's NE face |
| vo_esri.jpg | Esri World Imagery export (same bbox as above), re-fetched Dec 2026 | Esri, Maxar and contributors, view only | Roofs; hall roof arc |
| lidar.npz, lidar.png, lidar_heights.txt | NRCan HRDEM 1 m DSM/DTM (2020), via `models/_tools/lidar_heights.py` | Open Government Licence - Canada | Roof levels: hall 10.1 m, N arm and stage 8.2 m, link 8.5 m above datum 1108.62 m |

Street View elsewhere: Google "UC Geospatial" trekker panos (May-Jul 2026) W of CHG show only CHF
and trees; no pano was found S or SE of CHG (several viewpoints returned no imagery). The 2019
"University Theatre" pano is an interior.
