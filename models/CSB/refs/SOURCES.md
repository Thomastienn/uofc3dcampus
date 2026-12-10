# CSB sources

## Committable photos

None. Wikimedia Commons searches (text and geosearch around 51.1600, -114.2170) returned
nothing usable before the API rate-limited this client, and Openverse/Flickr only had
CC BY-NC-ND photos of the campus. All photos used are view-only (below).

## View-only (refs/view_only/, gitignored, never committed)

| File | URL | Author / owner | Licence |
|---|---|---|---|
| vo1_east_campus.jpg | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2019-10/Spyhill%20campus_2.jpg | University of Calgary | all rights reserved |
| vo2_entrance_night.jpg | https://www.ucalgary.ca/facilities/buildings-grounds/buildings/clinical-skills-building (hero "CSB Night.png") | University of Calgary | all rights reserved |
| vo3_entrance_day.jpg | https://vet.ucalgary.ca/sites/default/files/2020-01/DSC00004_lowres-edited_0.jpg | University of Calgary | all rights reserved |
| vo4_spine_interior.jpg | https://vet.ucalgary.ca/sites/default/files/2020-01/low-res140829_EDIT_Vet_Med_012.jpg | University of Calgary | all rights reserved |
| sv_*.png (8) | Google Street View, Jun 2026 capture (UC Geospatial), pano URLs in refs/view_only/SHOTS.md | Google | all rights reserved |
| vo5_esri_aerial_z18.jpg | Esri World Imagery tiles z18 around the OSM centroid | Esri and its providers | view-only (Esri terms) |

## Footprint

OSM way/307470161 "Clinical Skills Building", ODbL, (c) OpenStreetMap contributors.
Floor plan CSB/F01 (c) University of Calgary; only the derived outline plot `refpack/plans/01.png`
and `outlines.json` are committed.

## Heights

NRCan HRDEM 1 m DSM/DTM (2020), via models/_tools/lidar_heights.py; output (lidar.npz, lidar_heights.txt,
lidar.png) is saved under refs/view_only/ (gitignored). Contains information licensed under the Open
Government Licence - Canada. Not a photo; no image is committed.
