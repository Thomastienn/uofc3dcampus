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
| kv_225111611.jpg | KartaView 225111611 (sequence 1163611 #1252) | CC BY-SA 4.0 | From (-16, -26), heading 71: CHF W face, junction of hall and office wing; floor 02 window with deep reveal, beige precast panels, white pilasters. Looked at only. |
| kv_131271783.jpg, kv_201559011.jpg, kv_30427551.jpg, kv_30427552.jpg, kv_201559005.jpg | KartaView 131271783, 201559011, 30427551, 30427552, 201559005 | CC BY-SA 4.0 | Walk and roads W of CHF; CHF mostly hidden by trees or in the dark. Not used. |
| c_UofC-Aerial.JPG | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | CC BY 2.5 (Qyd) | Oblique winter aerial from the SSW. CHF lit W face and flat roofs at the same level end to end, CHE and CHD behind, RT in front. Low resolution; looked at only. Free, reusable by every Craigie block. |
| c_Craigie_Hall.jpg | https://commons.wikimedia.org/wiki/File:University_of_Calgary_Craigie_Hall.jpg | CC BY-SA 4.0 (Jgcab) | CHD tower and a lower cream block (CHC/CHE). No CHF. |
| vo_esri.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (bbox -114.131235,51.076475,-114.130134,51.077289, bboxSR 4326, imageSR 3857, 616 x 720 px, about 0.126 m/px) | Esri, Maxar and contributors, view only | CHF roof: flat membrane roof at one level split by 4 transverse joints, W wall visible as a strip (roof leans ~2 m NE); CHG link roof on the E side. Used for a view-only top cmp (`renders/view_only/`). Note: requesting imageSR 4326 squashes the image (ArcGIS adjusts the extent), use 3857. |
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
