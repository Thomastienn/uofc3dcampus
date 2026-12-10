# HNSC reference sources

No committable (CC0 / CC BY / CC BY-SA / PD) photo of the current building (opened 2022) was
found, so `refs/` holds no photos. Everything below is view-only and lives in the gitignored
`refs/view_only/`.

Footprint: OpenStreetMap way/990521865 "Hunter Student Commons", ODbL, (c) OpenStreetMap
contributors.

Heights checked against City of Calgary Open Data, "3D Buildings - Citywide"
(https://data.calgary.ca/resource/cchr-krqg.json, `within_circle` 90 m around the centroid), Open
Government Licence - City of Calgary. The set predates HNSC (it still has the MacKimmie Block, struct
1557102); used only for ground elevations. Raw answer: `view_only/city3d.json`.

## View only (`view_only/`, never commit)

| File | URL | Author | Licence |
|---|---|---|---|
| vo_uc_spring2023_037.jpg | https://www.ucalgary.ca/facilities/buildings-grounds/buildings/hunter-student-commons (2023-05/230523_Spring-Season-on-Campus-037.jpg) | University of Calgary | All rights reserved |
| vo_uc_dsc06347.jpg | https://ucalgary.ca/hunter-student-commons/support-creates-success (2022-10/DSC06347_0.jpg) | University of Calgary | All rights reserved |
| vo_uc_vstrat_ext.jpg | https://ucalgary.ca/news/hunter-student-commons-enhances-student-experience (2022-10/V Strategies - building exterior - support creates success.jpg) | V Strategies / University of Calgary | All rights reserved |
| vo_uc_220914_043.jpg | https://ucalgary.ca/news/honouring-past-we-prepare-students-bright-future (2022-10/220914_Hunter-Student-Commons-043.jpg) | University of Calgary | All rights reserved |
| vo_uc_spring2023_010.jpg | https://ucalgary.ca/news/mackimmie-complex-project-wins-design-excellence-award (2024-01/230606_Spring-Campus-010.jpg) | University of Calgary | All rights reserved |
| vo_uc_launch_mk2_6952.jpg | https://ucalgary.ca/news/hunter-student-commons-gift-future-generations-ucalgary-students (2022-10/10 MK2_6952 Shellard.jpg) | Adrian Shellard / University of Calgary | All rights reserved |
| vo_kh_142630.jpg | https://www.knippershelbig.com/en/projects/mackimmie-tower/ (142630-picture.jpg), shared with models/MT | Knippers Helbig | All rights reserved |
| vo_esri_sat.jpg | Esri World Imagery MapServer export, 150 x 150 m around the centroid, imageSR 3857 | Esri, Maxar and contributors | View only |

Looked at and discarded (interiors, or the demolished MacKimmie Block): the other photos on the
"honouring past" and launch pages, DSC05751, 220914_Hunter-Student-Commons-022/-041, Commons_2.

## Searched, nothing usable

- Wikimedia Commons: full-text search ("Hunter Student Commons", "MacKimmie"), geosearch 200 m
  around the centroid (newest relevant file, MacKimmie Library Tower DSC00129 by Daderot, is from
  2013), Category:University of Calgary. No photo of the 2022 building.
- Web searches (UCalgary news and facilities, DIALOG, Gauntlet, Flickr, video). DIALOG project and
  award pages and the CBE Facade Map serve no image URLs to curl.
- Commons File:UofC-Aerial.JPG predates the 2020 demolition, so it does not show this building.

Remodel (archkit) note: vo_uc_spring2023_037.jpg re-downloaded from
https://ucalgary.ca/sites/default/files/2023-05/230523_Spring-Season-on-Campus-037.jpg (Canon 5D Mark III,
(c) University of Calgary 2023, all rights reserved), resized to 1500 px; view-only. The other view-only files
listed above were not present in the remodel worktree.

## Street View 2026 (view-only, not committed)

Seven Google Street View screenshots (UC Geospatial tour, Jun-Sep 2026) in the gitignored `refs/view_only/sv_*.png`; log in
`refs/view_only/SHOTS.md`. They set the entrance looks (`[seen sv <date>]` in build.py and refpack/REFS.md). No free photo found.
