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
| Red / dark / teal panel strip on junction faces and wing ends | [inferred, unverified]: seen on KA only; no recent RU exterior photo found |
| Hex centre louvres (3 per face near the top) | [seen] KA; [inferred] on RU |
| Roof: gravel, 0.3 m parapet, penthouse with gravel roof | [inferred] |
| Short jogs of the ring (< 2.8 m) | plain wall |

## Entrances (OSM positions from data/osm_paths.json; no node ids: Overpass blocked)

| Door | Position | Look |
|---|---|---|
| W junction (7,13), entrance=yes (-10.4, 2.1), main | [OSM] centred on the chord | [inferred] from KA ref1: glazed double door (2 x 0.95 m), 0.4 m recess, bronze frames, flat concrete canopy 1.6 m out at 2.95 m, strip above. Old build had the door here too |
| NE junction (34,0), entrance=yes (5.3, 6.4), courtyard | [OSM] centred on the chord | same as W [inferred] |
| SW wing end jog (18,19), entrance=exit (-21.8, -27.0) | [OSM] (snaps to vertex 18) | single leaf 0.75 m, dark solid door, [inferred] |

Cameras: ent_W, ent_NE, ent_exit (renders/). Before/after of ent_W: renders/cmp_ent_W_before_after.jpg.

## Sources
ref1_qyd_aerial.jpg (CC BY 2.5, distant winter aerial, 270 px crop): massing only. View only (not committed):
Esri World Imagery (vo_esri_sat.jpg), UCalgary KA exterior photo (vo_ucal_ka_exterior.jpg), lidar.npz|txt|png.
No camera fitted: no free eye-level photo of RU exists. A web search for Rundle exterior photos found none.

## Known gaps
Real RU entrance look, panel strips and roof plant unverified. UCalgary Digital Collections
(digitalcollections.ucalgary.ca) has aerials of Rundle and Kananaskis Halls, not checked in detail.
