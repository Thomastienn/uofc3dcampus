# HRIC reference sources

Committable photos (free licences), downscaled to 768 px max on the long side.

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_qyd.jpg | https://commons.wikimedia.org/wiki/File:Foothills_Hospital.JPG | Qyd | CC BY-SA 3.0 | Crop. Foothills campus from Cougar Ridge (W, ~5 km). HRIC roofline and lab exhaust stacks behind the glass Cal Wenzel Precision Health Building (CWPH) |
| ref2_atrium_walli.jpg | https://commons.wikimedia.org/wiki/File:HRIC_Atrium.JPG | Al-Karim Walli | Public domain | HRIC atrium interior: bar east wall (grey metal panels, window groups), skylight roof, tree columns |
| ref3_atrium_awalli.jpg | https://commons.wikimedia.org/wiki/File:Libin_Institute_HRIC_atrium,_Health_Sciences_Campus,_University_o_f_Calgary.jpg | Awalli | CC BY-SA 3.0 | Fisheye view down the atrium: long skylight, height of the atrium |

View only (`view_only/`, gitignored, not committed):

| File | URL | Author | Licence |
|---|---|---|---|
| vo_ucalgary_hero.jpg | https://ucalgary.ca/facilities/buildings-grounds/buildings/health-research-innovation-centre (hero image) | University of Calgary | All rights reserved |
| vo_ucalgary_atrium.png | same page (hric980.png) | University of Calgary | All rights reserved |
| vo_superplastisizer_2399694163.jpg, vo_superplastisizer_2399694167.jpg | https://www.flickr.com/photos/66159648@N00/2399694163, .../2399694167 | Superplastisizer | All rights reserved |
| vo_hunterdouglas_4721003790.jpg | https://www.flickr.com/photos/46473715@N05/4721003790 | Hunter Douglas Contract | All rights reserved (shows CWPH/TRW, not HRIC) |
| vo_esri_aerial_z18.jpg | Esri World Imagery tiles, zoom 18 | Esri and partners | Proprietary, view only |

Footprint: OpenStreetMap way/487856208 (Health Research Innovation Centre), ODbL, (c) OpenStreetMap contributors.
Plans: `data/HRIC.json` UCalgary wayfinding plans, (c) University of Calgary. Only the derived plots in `../refpack/plans/` are committed.

Heights: NRCan HRDEM 1 m LiDAR DSM/DTM (2020), via models/_tools/lidar_heights.py HRIC; raster outputs stay gitignored in view_only/.
View-only hero re-fetched for the remodel from the UCalgary page above (1024 px, view_only/vo_ucalgary_hero.jpg). Other view-only files listed above were not present in this worktree.
