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

## Massing and facades

| Part | Status |
|---|---|
| Y plan: three wings + hex centre (core ids 7,13,21,24,34,0) | [seen] Esri aerial, ref1, OSM, [lidar] |
| 7 window rows over a half-sunk basement row (1.65 m), 2.75 m storeys | [seen] KA ref1, vo_ucal_ka_exterior; [lidar] total height |
| Pier-and-spandrel precast, one wide window per bay (OSM length / 3.75 m), piers 0.45 m | [seen] KA photos; bay count [inferred] |
| Tan precast colour, grey basement band | [seen] KA vo_ucal_ka_exterior (RU colour [inferred]) |
| Red/blue panel strip over the NE door and junction corners | [seen sv 2026-06 sv_NE, sv_face_NE_wing] (colours approximate: model teal/red/dark); other junction [inferred]. Removed from wing ends (blank walls seen sv_E, sv_exit) and over the W door (none seen) |
| Bowed spandrels | [seen sv 2026-06 sv_W_wide, sv_face_*]; modelled as a 7 cm proud slab, not a curve |
| Wall colour cream/tan precast, ribbon windows dark, basement windows | [seen sv 2026-06] matches the model; window rhythm (pier about 2.4 m in photo vs bay 3.75 m model) not measured |
| Hex centre louvres (3 per face near the top) | [seen] KA; [inferred] on RU |
| Roof: gravel, 0.3 m parapet, penthouse with gravel roof | [inferred] |
| Short jogs of the ring (< 2.8 m) | plain wall |

## Entrances (OSM positions from data/osm_paths.json; no node ids: Overpass blocked)

| Door | Position | Look |
|---|---|---|
| W junction (7,13), entrance=yes (-10.4, 2.1), main | [OSM] centred on the chord | [seen sv 2026-06 sv_W, sv_W_close, sv_W_wide]: dark brown leaf pair, glazed upper part, lighter transom, dark frame, 0.4 m recess, 2 grey concrete steps (rise about 0.4 m total, estimate), thin flat canopy (fascia 0.2) about 3 piers wide, brick-infill side windows, low dark rubble wall right of the steps, no strip/panels above. Leaf glazing is 1/3 of the leaf in the photo; model glazes the whole leaf dark [approximation] |
| NE junction (34,0), entrance=yes (5.3, 6.4), courtyard | [OSM] centred on the chord | [seen sv 2026-06 sv_NE, sv_NE_close]: dark leaves in a recess, flush path, no steps, no canopy, red panels above. Leaf count 2 and glazing [inferred] (tree hides it). Under-overhang recess not modelled |
| SW wing end jog (18,19), entrance=exit (-21.8, -27.0) | [OSM] (snaps to vertex 18) | [inferred] single leaf 0.75 m, dark solid door; spruce hides it in sv_exit, sv_exit_wide (end wall seen blank tan panels) |

Cameras: ent_W, ent_NE, ent_exit (renders/). Before/after of ent_W: renders/cmp_ent_W_before_after.jpg.

## Sources
ref1_qyd_aerial.jpg (CC BY 2.5, distant winter aerial, 270 px crop): massing only. View only (not committed):
Esri World Imagery (vo_esri_sat.jpg), UCalgary KA exterior photo (vo_ucal_ka_exterior.jpg), lidar.npz|txt|png.
View-only Street View (UC Geospatial, Jun 2026; renders/view_only/, not committed): sv_W (and _close, _wide), sv_NE (_close), sv_E, sv_exit (_wide), sv_face_SW/NE/NW_wing. VIEWS sv_W, sv_W_close in build.py; MK_CAMS=sv_W. No free (Commons) photo exists; Mapillary/Flickr/ucalgary.ca not tried. A web search for Rundle exterior photos found none.

## Known gaps
Real RU entrance look, panel strips and roof plant unverified. UCalgary Digital Collections
(digitalcollections.ucalgary.ca) has aerials of Rundle and Kananaskis Halls, not checked in detail.

Still [inferred]: SW exit door look (tree hides it), NE door leaf count/glazing, E/S faces (no pano), roof/penthouse, hex louvres, the second junction's panel strip, S/E wing window rhythm.
