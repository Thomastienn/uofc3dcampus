# ENF reference sources

Committable (free licence). KartaView photos are CC BY-SA 4.0 (attribution: KartaView
contributors, https://kartaview.org); full frames (1280 x 720) downscaled to 768 x 432:

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_kv_se.jpg | https://kartaview.org, photo id 223126595, sequence 1161349 (2018-04-05); API https://api.kartaview.org/2.0/photo/?sequenceId=1161349, image via cdn.kartaview.org (large thumbnail) | KartaView contributor | CC BY-SA 4.0 | S and E faces from the road SE |
| ref2_kv_se.jpg | https://kartaview.org, photo id 173110145, sequence 979567 (2017-11-30), same API | KartaView contributor | CC BY-SA 4.0 | S face and SW corner |
| ref3_kv_s.jpg | https://kartaview.org, photo id 208484197, sequence 1134109 (2018-03-08), same API | KartaView contributor | CC BY-SA 4.0 | E face from the road S of the plaza |

View-only material (`view_only/`, gitignored, never committed):

| File | URL | Author | Licence | Shows ENF? |
|---|---|---|---|---|
| vo_esri_top.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-12705293.75,6635261.75,-12705070.90,6635452.76&bboxSR=3857&imageSR=3857&size=1400,1200 (model x -70..70, y -60..60, 10 px/m) | Esri, Maxar et al. | Esri terms | yes, roof (roofs lean east) |
| kv/*.jpg (file name = photo id) | KartaView large thumbnails of ids 173110141-145, 173689231-235, 203469851-855, 208484195-199, 223126591-595 (sequences 979567, 980205, 1129195, 1134109, 1161349) | KartaView contributors | CC BY-SA 4.0 (working copies) | yes: the third frame of each triple shows the S face, the second the E face |

Searched without a usable photo: web search (UCalgary news, GEC Architecture civil engineering
wing pages, ConstructConnect, EEEL / Block G pages), UCalgary digital collections (HTTP 403 to
scripts), Wikimedia Commons geosearch within 250 m (Meshwest Calgary set by Mack Male: indoor
event photos; UCalgaryTFDL.jpg, UofC-Aerial.JPG: other buildings), ENG's committed
ref1_jgcab_ti.jpg (Commons, Jgcab, CC BY-SA 4.0: ENF hidden behind the Taylor Institute),
neighbours' SOURCES.md (ENE, ENC, ENG, CCIT). The first pass's GEC renderings of the proposed
re-clad (gecarchitecture.com, all rights reserved) were not reused: the renovation is unbuilt
(UCalgary news, Oct 2026), so the photos show the existing 1982 building.

Heights: City of Calgary "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
struct_id 1557085 is the whole engineering complex, so it gives no ENF height. Heights come from
a camera fit on the three KartaView photos (refpack/REFS.md).

Footprint: OpenStreetMap way/270493220 "Engineering Block F", (c) OpenStreetMap contributors, ODbL.
Floor plans: data/ENF.json (c) University of Calgary; only derived outline plots are in refpack/plans/.
