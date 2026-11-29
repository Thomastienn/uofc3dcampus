# MSC reference photo sources

Committable photos only (free licences) live in this folder. View-only downloads live in
`view_only/` (gitignored, never committed) and are listed below so they can be fetched again.

| File | URL | Author | Licence |
|---|---|---|---|
| ref1_msc_summer.jpg | https://commons.wikimedia.org/wiki/File:Msc_summer.jpg | Bgwest (en.wikipedia) | Public domain |

Footprint: OpenStreetMap way/4973040 ("MacEwan Student Centre"), (c) OpenStreetMap contributors, ODbL.
Floor outlines in `../refpack/plans/` are derived from the University of Calgary wayfinding plans
(`data/MSC.json`, (c) University of Calgary); only the derived outline plots are committed.

Heights: City of Calgary Open Data, "3D Buildings - Citywide"
(https://data.calgary.ca/resource/cchr-krqg.json, query `within_box(polygon, 51.0788, -114.1326,
51.0776, -114.1308)`), struct_id 1557090, Open Government Licence - City of Calgary. Ground
1109.22 m (E corner, model (57, -2)) to 1111.94 m (SE entrance, model (19, -34)); rooftop
1129.63 m at model (-17, 14). Saved as `view_only/city_msc.json`.

## View-only downloads (`view_only/`, gitignored)

| File | URL | Licence | Used for |
|---|---|---|---|
| vo_fl_6040430028.jpg | https://www.flickr.com/photos/hhs/6040430028/ | All rights reserved | SE face frontal from the lawn; cmp `renders/view_only/cmp_vo_fl_6040430028.jpg` |
| vo_fl_6039880827.jpg | https://www.flickr.com/photos/hhs/6039880827/ | All rights reserved | SE entrance close, oblique from the SW: tower and drum heights |
| vo_fl_5461381121.jpg | https://www.flickr.com/photos/m_d_v_c_a/5461381121/ | All rights reserved | SE entrance in winter, steps and banners |
| vo_fl_49718638591.jpg | https://www.flickr.com/photos/pokoroto/49718638591 | All rights reserved | SE face frontal in winter |
| vo_fl_45744588634.jpg | https://www.flickr.com/photos/bencito_traveller/45744588634 | All rights reserved | SE face oblique from the lawn |
| vo_fl_241195339.jpg | https://www.flickr.com/photos/chealion/241195339 | CC BY-NC 2.0 | wing corner, close |
| vo_fl_1096683173.jpg, vo_fl_1097538234.jpg | https://www.flickr.com/photos/m_d_v_c_a/1096683173/, .../1097538234/ | All rights reserved | views out of a window; not used |
| vo_cana_7-0004.jpg | https://cana.ca/get/files/image/galleries/7-0004.jpg (page https://cana.ca/project-details/University-of-Calgary-MacEwan-Student-Centre) | All rights reserved | aerial from the E, c. 1987; cmp `renders/view_only/cmp_vo_cana_7-0004.jpg` |
| vo_cana_8-0007.jpg | https://cana.ca/get/files/image/galleries/8-0007.jpg | All rights reserved | interior atrium; not used |
| vo_uc_hero.jpg | https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-04/MacHall_011A9013_4_5_fused_FE%20%283%29.jpg | All rights reserved | SE entrance from the plaza |
| vo_mcec_campus2015.jpg | https://macewancentre.com/wp-content/uploads/2020/08/Campus2015-2522-PS68-LOW.jpg | All rights reserved | MacEwan Hall with MSC hidden by trees; not used |
| vo_esri_sat.jpg | Esri World Imagery export, server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export, 150 m square, bboxSR/imageSR 3857 | Esri terms, view only | roof; overlay `renders/view_only/sat_overlay.jpg` |
| c_MacEwan_Hall_mall_U_of_C_8393674154.jpg | https://commons.wikimedia.org/wiki/File:MacEwan_Hall_mall,_U_of_C_(8393674154).jpg | CC BY-SA 2.0 | interior atrium; not used |
| c_UCalgaryTFDL.jpg | https://commons.wikimedia.org/wiki/File:UCalgaryTFDL.jpg (Jgcab) | CC BY-SA 4.0 | taken from the MSC E-corner patio (tables at F1-roof level); no MSC wall in view |
| c_University_of_Calgary_Campus.jpg | https://commons.wikimedia.org/wiki/File:University_of_Calgary_Campus.jpg (Jgcab) | CC BY-SA 4.0 | campus view; MSC not legible |
| c_UofC-Aerial.JPG | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG (Qyd) | CC BY 2.5 | campus aerial; MSC too small |
| city1.json, city_msc.json | https://data.calgary.ca/resource/cchr-krqg.json | OGL - City of Calgary | heights (above) |

Searched without new MSC exterior results: Commons geosearch (300 m) and text search, Commons
Category:University of Calgary, KartaView API (no photos within 200 m), Flickr search pages
(text "macewan student centre", "mac hall university of calgary", "university of calgary macewan
exterior"; thumbnails viewed, the useful ones are listed above), UCalgary Digital Collections
(blocked by a bot check), Students' Union and MacEwan Centre pages, The Gauntlet (pages 404 or
without images).
