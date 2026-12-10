# TFDL reference photos

All downscaled to max 768 px on the long side.

| File | Source | Author | License |
|------|--------|--------|---------|
| ref1_daderot.jpg | https://commons.wikimedia.org/wiki/File:Taylor_Family_Digital_Library_-_University_of_Calgary_-_DSC00189.JPG | Daderot | CC0 |
| ref2_quad.jpg | https://commons.wikimedia.org/wiki/File:TFDL_Quad_UofC.jpg | Shahroze | CC BY-SA 4.0 |
| ref3_jgcab.jpg | https://commons.wikimedia.org/wiki/File:UCalgaryTFDL.jpg | Jgcab | CC BY-SA 4.0 |
| ref4_oclc.jpg | https://www.flickr.com/photos/oclcpar/4352164244 | OCLC Research (photo by Günter Waibel) | CC BY 2.0 |

ref4 is a construction-site photo: the long facade under construction (top)
and the architect's rendering on the hoarding. It has no camera.

Cameras: ref1 and ref2 reuse the old model's fits; ref3 was placed by eye
(from the WNW, elevated terrace).

## View only (not committed, in `view_only/`, gitignored)

| What | Source | Credit | Used for |
|---|---|---|---|
| sv_W, sv_W2, sv_N, sv_E, sv_E4, sv_E5, sv_NW2 | Google Maps Street View (UC Geospatial panoramas, Jun-Sep 2026) | UC Geospatial / Google | W entrance, mesh screen, cream block, N face, E-face fins, pedway |
| sat_z19.jpg | Esri World Imagery tiles, zoom 19 | Esri, Maxar, Earthstar Geographics | roof layout, ducts, roof colour |
| lidar.npz, lidar_heights.txt, lidar.png | NRCan HRDEM 1 m LiDAR (2020), via `models/_tools/lidar_heights.py` | Natural Resources Canada, Open Government Licence - Canada | every height |
| vo1_mdv | https://www.flickr.com/photos/m_d_v_c_a/5401511282 | MDV, CC BY-NC-ND 2.0 | fins on a long face (older pass) |
| sv14_W1, sv14_W2 | Google Maps Street View, May 2014 | Google | W entrance: canopy, fascia, column, hangers, door pairs, opener post |
| sv19_W3 | Google Maps Street View (University of Calgary pano, Jul 2019) | University of Calgary / Google | W entrance from the plaza |
| la_E1, la_E2, la_E2_doors | Apple Maps Look Around (E side road) | Apple | E entrance: steps, rails, ramp, piers, dark transom, door pairs; E service door |

Entrance positions: OpenStreetMap entrance nodes 2328301709 (W main), 12215142006 (E main),
12251409190 (N wing exit), (c) OpenStreetMap contributors, ODbL. The E service door and the wing
exit's exact bay are inferred (no clear photo).

Floor plans: UCalgary wayfinding plans (`data/TFDL.json`), derived plots only in `refpack/plans/`.

Footprint: OpenStreetMap way/539331376, (c) OpenStreetMap contributors, ODbL.
