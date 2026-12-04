# Sources

No committable photos were found (Wikimedia Commons geosearch: nothing within 300 m; Mapillary needs
a key). Every photo below is view-only: kept in `view_only/` (gitignored), used only to look and
measure, never committed.

- OpenStreetMap via Overpass, 2026-11-29: pitch way/189431065, masts node/10276622954-959 (`../refpack/osm_overpass.json`). (c) OpenStreetMap contributors, ODbL.
- Esri World Imagery, zoom 19 (~0.19 m/px), tiles fetched 2026-11-29. View only, not committed: crops in `view_only/`.
- View-only photos (University of Calgary Athletics, godinos.com, all rights reserved):
  - `godinos_goal_end_2022.jpg`: https://godinos.com/images/2023/5/30/Corry.20220917.223049.JPG (goal, fence, curb)
  - `godinos_team_goal_2022.jpg`: https://godinos.com/images/2022/9/1/2022_FH_Team_Photo__0003_DM.jpg (goal, fence)
  - `godinos_sideline_2026.jpg`: https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/godinos.com/images/2026/10/18/DSC01847.jpeg
  - `godinos_bleachers_2026.jpg`: https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/godinos.com/images/2026/10/17/EFH_2026-1017-CAL-314.jpg (aluminium bleachers behind the fence)
- View only: Google Street View pano 51.0784248,-114.1399962 (Jun 2024), looking south; hut and shed,
  `../renders/view_only/cmp_sv_n_*.jpg`.
- Hut and shed heights: NRCan HRDEM 1 m LiDAR (Calgary West 2020, Open Government Licence - Canada),
  DSM minus DTM, read with models/_tools/lidar_heights.py.
- City of Calgary Open Data, 3D Buildings - Citywide (https://data.calgary.ca/resource/cchr-krqg.json):
  checked for the north sideline huts, none listed.
- Ground: `data/terrain.json` (scripts/fetch_terrain.py), sampled like viewer/src/map/ground/terrain.ts.
