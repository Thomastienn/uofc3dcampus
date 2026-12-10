# MSC reference sources

Committable photos only (free licences) live in this folder. View-only material lives in
`view_only/` (gitignored, never committed) and is listed below so it can be fetched again and
its authors credited.

| File | URL | Author | Licence |
|---|---|---|---|
| ref1_msc_summer.jpg | https://commons.wikimedia.org/wiki/File:Msc_summer.jpg | Bgwest (en.wikipedia) | Public domain |

Footprint: OpenStreetMap way/4973040 ("MacEwan Student Centre"), (c) OpenStreetMap contributors, ODbL.
Floor outlines in `../refpack/plans/` are derived from the University of Calgary wayfinding plans
(`data/MSC.json`, (c) University of Calgary); only the derived outline plots are committed.

Heights: Natural Resources Canada, HRDEM 1 m mosaic, DSM and DTM (LiDAR Calgary 2020),
https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/3_3-mosaic-1m-dsm.tif and
`-dtm.tif`, Open Government Licence - Canada. A 150 m window was read into
`view_only/hrdem.npz`. Cross-check: City of Calgary Open Data "3D Buildings - Citywide"
(https://data.calgary.ca/resource/cchr-krqg.json, struct_id 1557090), Open Government Licence -
City of Calgary: rooftop 1129.63 m = the vault ridge.

## View only (`view_only/`, gitignored)

| File | Source | Licence | Used for |
|---|---|---|---|
| sv_*.jpg | Google Street View: UC Geospatial panoramas (May-Jul 2026) and "Choose UCalgary" user panoramas (Oct 2022), opened as `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=<lat>,<lon>&heading=<h>&pitch=<p>&fov=<f>` | Google terms, view only | facades; cmps in `../renders/view_only/cmp_vo_sv_*.jpg` |
| sat_z20*.jpg, tiles/ | Esri World Imagery tiles, zoom 20 (server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile) | Esri terms, view only | roof outlines and features; `../renders/view_only/cmp_vo_top.jpg` |
| vo_fl_6040430028.jpg | https://www.flickr.com/photos/hhs/6040430028/ (hhs, 2011) | All rights reserved | SE frontal: storey bands |
| hrdem.npz, ndsm_rot.npy | NRCan HRDEM (above) | OGL - Canada | heights, terrace outlines (`../renders/view_only/cls*.jpg`) |
| city_msc.json | City of Calgary 3D Buildings (above) | OGL - City of Calgary | height cross-check |

Earlier view-only references used by the previous model (still credited): Flickr
hhs/6039880827, m_d_v_c_a/5461381121, pokoroto/49718638591, bencito_traveller/45744588634,
chealion/241195339 (CC BY-NC 2.0); CANA project photos 7-0004 and 8-0007
(https://cana.ca/project-details/University-of-Calgary-MacEwan-Student-Centre); the UCalgary
MacHall hero image; Wikimedia Commons "MacEwan Hall mall, U of C" (CC BY-SA 2.0), "UCalgaryTFDL"
and "University of Calgary Campus" (Jgcab, CC BY-SA 4.0), "UofC-Aerial" (Qyd, CC BY 2.5).

Searched without new free-licence MSC exterior photos: Commons geosearch (250 m) and text search
(Dec 2026: only interiors, e.g. "Students Union University of Calgary Offices.jpg", CC0, and the
"Meshwest Calgary" set, CC BY-SA 2.0); earlier by the previous model: KartaView (no imagery within
200 m), Flickr search, UCalgary Digital Collections (bot check).

Also viewed (view-only, not committed): Google Street View pano K024iQmCGemxJE5BV-hqFQ, May 2014
(`view_only/sv_gpu_SE_h331_2014-05.jpg`, `sv_gpu_SE_h345_fov35_2014-05.jpg`), Google terms. Commons
MacEwan Hall photos (Daderot CC0, under_volcano CC BY-SA 2.0) show MacEwan Hall (MH) and its interior,
not MSC, so they are not copied here.
