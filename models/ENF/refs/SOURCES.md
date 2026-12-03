# ENF reference sources

Committable (free licence). KartaView photos are CC BY-SA 4.0 (attribution: KartaView
contributors, https://kartaview.org); full frames downscaled to 768 px wide:

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_kv_se.jpg | https://kartaview.org, photo id 223126595, sequence 1161349 (2018-04-05); API https://api.kartaview.org/2.0/photo/?sequenceId=1161349, image via cdn.kartaview.org (large thumbnail) | KartaView contributor | CC BY-SA 4.0 | S and E faces from the road SE |
| ref2_kv_se.jpg | https://kartaview.org, photo id 173110145, sequence 979567 (2017-11-30), same API | KartaView contributor | CC BY-SA 4.0 | S face and SW corner |
| ref3_kv_s.jpg | https://kartaview.org, photo id 208484197, sequence 1134109 (2018-03-08), same API | KartaView contributor | CC BY-SA 4.0 | E face from the road S of the plaza |
| ref4_kv_w.jpg | https://kartaview.org, photo id 105702077, sequence 552537 (2017-08-24), same API (copy of models/ENE/refs/ref1_kv_sw.jpg) | KartaView contributor | CC BY-SA 4.0 | W face, stair tower, loading door, from the W parking lot |

View-only material (`view_only/`, gitignored, never committed):

| File | URL | Author | Licence | Shows ENF? |
|---|---|---|---|---|
| vo_esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-12705293.75,6635261.75,-12705070.90,6635452.76&bboxSR=3857&imageSR=3857&size=1400,1200&format=jpg&f=image (model x -70..70, y -60..60, 10 px/m) | Esri, Maxar et al. | Esri terms | yes, roof (roofs lean east) |
| lidar.npz, lidar_heights.txt, lidar.png | NRCan HRDEM 1 m DSM/DTM (2020), via models/_tools/lidar_heights.py | Natural Resources Canada | Open Government Licence - Canada | yes: roof levels, ground on every side |
| Google Maps (no file kept) | https://www.google.com/maps (Street View layer around 51.0794, -114.1326) | Google | Google terms | no: car panos rendered black, thumbnails 403, no photo spheres near ENF |
| KartaView 163863175 and others (no file kept) | sequence 969873 and neighbours via the API above | KartaView contributors | CC BY-SA 4.0 | no usable view of the W or N faces |

Status of the building (late 2026): UToday, "Engineering talent pipeline...", 22 Oct 2026
(https://ucalgary.ca/news/engineering-talent-pipeline-ever-evolving-facilities-one-ucalgarys-oldest-faculties)
describes the ENF renovation as a proposal; GEC Architecture's project page
(https://gecarchitecture.com/?p=2194, all rights reserved, not reused) and ConstructConnect
(https://projects.constructconnect.com/details/5270571-university-of-calgary-enf-engineering-block-renovations)
list it as unbuilt. So the 2017-18 photos show the current building.

Searched earlier without a usable photo: UCalgary news, GEC pages, UCalgary digital collections
(HTTP 403 to scripts), Wikimedia Commons geosearch within 250 m, ENG's ref1_jgcab_ti.jpg (ENF hidden
behind the Taylor Institute).

Heights: NRCan HRDEM LiDAR (above). City of Calgary "3D Buildings - Citywide"
(https://data.calgary.ca/resource/cchr-krqg.json) struct_id 1557085 covers the whole complex: no
ENF height.

Footprint: OpenStreetMap way/270493220 "Engineering Block F", (c) OpenStreetMap contributors, ODbL.
Floor plans: data/ENF.json (c) University of Calgary; only derived outline plots are in refpack/plans/.
