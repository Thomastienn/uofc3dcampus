# RU: Rundle Hall, reference pack (archkit remodel)

No floor plan exists in `data/`. Footprint: OSM way/25619424 (`refpack/osm.json`, ODbL), tags
`building:levels=7`, `height=25`, `building=residential`, `name=Rundle Hall`, `addr 111 University Gate NW`,
`source=UofCRes`. `refpack/plans/outlines.json` was hand-made from osm.json (extract_plans finds no
`data/osm.json` entry for RU): vertex-mean centroid 51.0750276, -114.1327786, footprint 1185 m2, 42 vertices.
Rundle and Kananaskis (KA) are the 1965 twin halls; the OSM ring has small jogs that are kept (vertex ids in build.py).

## Heights [lidar] (NRCan HRDEM 1 m, 2020; saved in refs/view_only/lidar_heights.txt)
Datum = 10th pct ground; ground by side within +0.0..+0.2 m: z = 0 is the ground at the entrances.

| Level | DSM above datum | Model z |
|---|---|---|
| Wing roofs (619 m2) | 21.3 | roof 20.9, parapet top 21.2 [lidar] |
| Hexagonal centre (77 m2) | 24.9 | 24.8 [lidar] |
| Penthouse (80 m2) | 26.7 (top 99th pct 26.8) | 26.6, set back to 0.7 scale of the hex [lidar] |

Old build notes kept: wing roof 21 m, hex about 25 m, penthouse 26.5-26.8, no taller plant (KA has plant to 29 m);
old viewer ground along the ring -0.23..+0.06 m, walls down to -0.53 (new feet at -0.3).

## Rework 2026-12-21: what changed and from which picture
Newest pictures: Street View Jun-Aug 2026 (all `sv_*`), City aerial 16-18 Sep 2026 (`aerial_2026_09.jpg`, 0.094 m/px).

| Change | Source |
|---|---|
| Wing ends blank: aggregate panels with joints 1.38 m high; the strip in the middle and the window columns are gone | sv_E, sv_exit, sv_face_SW_wing 2026; aerial (all three ends, the north one too) |
| Red, dark and blue-grey stair glazing in the 3 m notch between long face and wing end | panel order read off sv_face_NE_wing 2026-06 (E wing); same order on the SW and NW wings [inferred] |
| No green panels; red (189,75,79) and blue-grey (65,89,101) sampled in sun | sv_face_NE_wing |
| W junction: three equal window columns, thin canopy over all of them, window over rubble stone on each side, 3 steps between low rubble walls | sv_W, sv_W_close 2026-06 |
| NE junction: window, glazing in 3 columns, window. Storeys 1, 4, 5, 6 of the glazing seen, 2, 3, 7 [inferred] | sv_NE, sv_face_NE_wing 2026-06 |
| S junction: three window columns, no strip | aerial 2026-09 (pier shadows, no dark strip); windows as on the twin, KA sv_faceN 2026-08 |
| Core open on the west: terrace behind a frame of 3 bays with a solid rail, frame returns along both wings, small grey roof at 23.5 m | sv_face_SW_wing 2026; aerial 2026-09; lidar floor 21.3 |
| Penthouse outline | aerial 2026-09, checked with lidar |
| Slots under the core roof on the NE face only | dark line in the aerial 2026-09; 3 groups as on KA sv_entSW_d 2026-08 |
| Basement band in the same cream precast | sv_face_NE_wing, sv_W |
| Spandrels bow out 0.12 m, windows have a wide pane between narrow vents, bronze bars | sv_NE, sv_face_NE_wing |
| Roofs: flat, light slab rim, no parapet, thin dark edge; grey field | aerial 2026-09; lidar (21.2 right to the edge) |

Kept: Y plan, 7 storeys of 2.75 m over a half-sunk row of 1.65 m, 6 bays per long face, piers 0.45 m, heights.

## Entrances (OSM positions from data/osm_paths.json; no node ids: Overpass blocked)

| Door | Position | Look |
|---|---|---|
| W junction (7,13), entrance=yes (-10.4, 2.1), main | [OSM] centred on the chord | [seen sv_W, sv_W_close 2026-06]: brown leaf pair glazed in the upper part, transom, canopy, 3 steps to a 0.4 m platform |
| NE junction (34,0), entrance=yes (5.3, 6.4), courtyard | [OSM] centred on the chord | [seen sv_NE, sv_NE_close 2026-06]: brown door over the full width of the glazing, flush, no canopy. Leaf count 2 [inferred] (tree) |
| SW wing end notch (17,19), entrance=exit (-21.8, -27.0) | [OSM] | [inferred] from the same notch of the E wing: single dark glazed leaf beside a fixed pane |
| E wing end notch (28,31), not in OSM | [seen sv_face_NE_wing 2026-06] | dark glazed foot with a leaf, two bollards in front (not modelled) |

Cameras: ent_W, ent_NE, ent_exit; VIEWS for each Street View picture. The W pano is at (-32, 1.4), not (-35, 2).

## Sources
ref1_qyd_aerial.jpg (CC BY 2.5, distant winter aerial, 270 px crop): massing only. View only (not committed):
Esri World Imagery (vo_esri_sat.jpg), UCalgary KA exterior photo (vo_ucal_ka_exterior.jpg), lidar.npz|txt|png.
View-only Street View (UC Geospatial, Jun 2026; renders/view_only/, not committed): sv_W (and _close, _wide), sv_NE (_close), sv_E, sv_exit (_wide), sv_face_SW/NE/NW_wing. No free (Commons) photo exists; Mapillary/Flickr/ucalgary.ca not tried. A web search for Rundle exterior photos found none.

## Known gaps
[inferred]: glazing order on the SW and NW wing ends, dark glass at the foot of the NW notch, leaf count of the NE door, storeys 2, 3
and 7 of the NE glazing. The south face is only seen from above (aerial 2026-09). Small roof vents and the light mast on the E end are left out.
