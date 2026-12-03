# CHF (Craigie Hall Block F) photo and data sources

Craigie Hall is one complex split into blocks C, D, E, F and G. Block F (1966) is the long
two-storey wing on the W side of the complex: NW part offices, SE part room 101 under the raked
hall 202. CHG (University Theatre) joins its E side through a link; CHE joins its SE end.
Coordinates below are in the CHF model frame (metres, +X east, +Y north).

## Committable (free licence, in `refs/`)

| File | URL | Author | Licence | Craigie Hall blocks / faces shown |
|---|---|---|---|---|
| ref1_kv_131271777.jpg | https://kartaview.org (photo 131271777, sequence 892017 #2183, 2017-09-25; image via api.kartaview.org/2.0/photo imageProcUrl) | KartaView contributor | CC BY-SA 4.0 | Taken from (-18, -25), heading 84. **CHF W face, SE (hall) part**: blank exposed-aggregate beige precast between light pilasters, no windows, about 9 m tall. At right: the one-storey glazed RT link (way/35961860) and CHE behind it. Downscaled to 768 px. Used for a cmp. |
| ref2_kv_225111615.jpg | https://kartaview.org (photo 225111615, sequence 1163611 #1254, 2018-04-09) | KartaView contributor | CC BY-SA 4.0 | Taken from (-20, -7), heading 345. **CHF W face, NW (office) part** at right, mostly behind spruces: pilasters, windows on floor 02, blank floor 01. Downscaled to 768 px. Used for a cmp. |

## View only (`refs/view_only/`, gitignored, never committed)

| File | URL | Licence | Craigie Hall blocks / faces shown |
|---|---|---|---|
| kv_225111611.jpg | KartaView 225111611 (sequence 1163611 #1252, 2018-04-09) | CC BY-SA 4.0 | From (-16, -26), heading 71: CHF W face, junction of hall and office wing; floor 02 window with deep reveal, beige precast panels, white pilasters. Looked at only. |
| kv_131271783.jpg, kv_201559011.jpg, kv_30427551.jpg, kv_30427552.jpg, kv_201559005.jpg | KartaView 131271783, 201559011, 30427551, 30427552, 201559005 | CC BY-SA 4.0 | Walk and roads W of CHF; CHF mostly hidden by trees or in the dark. Not used. |
| c_UofC-Aerial.JPG | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | CC BY 2.5 (Qyd) | Oblique winter aerial from the SSW. CHF lit W face and flat roofs at the same level end to end, CHE and CHD behind, RT in front. Low resolution; looked at only. Free, reusable by every Craigie block. |
| c_Craigie_Hall.jpg | https://commons.wikimedia.org/wiki/File:University_of_Calgary_Craigie_Hall.jpg | CC BY-SA 4.0 (Jgcab) | CHD tower and a lower cream block (CHC/CHE). No CHF. |
| vo_esri.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox -114.1310919,51.0765562,-114.1302627,51.0772076, bboxSR 4326, imageSR 3857, 580 x 720 px, 0.1 m/px = model x -30..28, y -36..36) | Esri, Maxar and contributors, view only | CHF roof: light grey membrane, 4 transverse joints, two small hatches; roof leans ~2-3 m NE (off-nadir). Fetched 2026-12. Used for the view-only top cmp `renders/view_only/cmp_top.jpg`. |
| lidar.npz, lidar_heights.txt, lidar.png | NRCan HRDEM 1 m LiDAR (2020), via `models/_tools/lidar_heights.py` | Open Government Licence - Canada, view only (rasters not committed) | Roof DSM peak 8.9 m above the ground datum over 710 m2, ground flat (+0.0-0.2 m) on every side. Sets ROOF/TOP. |
| (none saved) | Google Maps Street View, pano JtpSXUarPiFIlzX2BGXw1A on University Ct NW, ~12 m W of the hall face | Google, view only | Tried 2026-12 with agent-browser: the coverage layer shows panoramas, but the pano viewer rendered black ("No Street View imagery available here") in the headless browser, so no screenshot was taken. |
| chf_risk.pdf | https://www.ucalgary.ca/risk/sites/default/files/teams/22/chf.pdf | (c) University of Calgary | Evacuation maps of CHF floors 01, 02, B1. No photo. |

Also looked at, from the sibling agents' lists (see models/CHG/refs/SOURCES.md): Flickr photos
2400495490, 2400495494, 5858424313, 5858426605, the UCalgary Craigie Hall hero image and the
Calgary Heritage 2025 photo. None shows a CHF face clearly.

Searched without finding more: web search for Craigie Hall exterior photos, "Craigie Hall F",
Roubakine recital hall; Wikimedia Commons (no Craigie Hall category); KartaView within 80 m of
the NW plaza, the W walk and the SE end (28 photos, 8 aimed at CHF).

## Footprint

- Plan outline: `data/CHF.json` floor 01 placed by `data/layout.json` (status placed). UCalgary
  floor plans (c) University of Calgary; only the derived plots in `refpack/plans/` are committed.
- Cross-check: OSM way/4973053 "Craigie Hall" (all of blocks C-F, building:levels 7, height 30
  for the CHD tower), (c) OpenStreetMap contributors, ODbL. 96.7 % of the CHF floor 01 outline
  lies inside it. Read from the Overpass result the CHD agent had already saved
  (models/CHD/work/osm.json), so no new Overpass request was made.
- Esri World Imagery (above): roof outline matches the plan within ~2 m (roof lean).

## Height data

- City of Calgary Open Data, "3D Buildings - Citywide" (https://data.calgary.ca/resource/cchr-krqg.json),
  Open Government Licence - City of Calgary. No separate CHF structure: struct_id 1557113
  covers Craigie Hall (ground 1106.89-1108.79 m, rooftop 1138.71 m = the CHD tower top), so it
  gives no CHF roof height. CHF height (~9 m) comes from the KartaView camera check instead.
