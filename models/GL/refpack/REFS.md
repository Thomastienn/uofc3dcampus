# GL (Glacier Hall) reference notes

Upper-year residence from the 1988 athletes' village, twin of Olympus Hall (OL). No floor plans.
Marks: [seen] photo or aerial, [osm], [lidar] NRCan HRDEM 1 m (2020), [inferred].

## Sources
- Footprint: OSM way/25619419 (ODbL); 3 levels, 11.5 m [osm]. Simplified in build.py (vertices within 0.15 m of a straight line dropped).
- LiDAR (view-only): datum 1107.22 m asl, ground +0.3 m (S, E) to +0.4 m (W, N); roof levels 10.7-11.5 m above datum, so ridge ~11.3 m above ground [lidar]. z=0 = ground floor at the main entrance, taken at ground (+0.3 m).
- UCalgary residence page hero photo, Esri World Imagery z20 (both view-only): materials, bays, gablets, porch, ridges [seen].
- ../OL/refs/ref1_ol_e.jpg (KartaView, CC BY-SA 4.0): twin building, shows porch and bays [seen]; its camera is far away, no cmp made.
- Old modelkit build (git history): ridge polyline, HALF 9.2, entrance (-6.0, -7.1) [inferred from UCalgary photo]. Replaced by the OSM door below.

## Massing
| Item | Value |
|---|---|
| Storeys | 3 x 2.9 m [inferred from OSM 3 levels / 11.5 m] |
| Eave | 8.7 m [osm/old build] |
| Ridge | 11.3 m [lidar]; ridge lines W wing (-35.5,-23)->(-35.5,2.3), middle (-35.5,2.3)->(3,3.2), NE diagonal ->(33,20.5), E wing ->(46.8,-3.8) [seen aerial] |
| Roof | brown, low pitch (rise 2.6 m over half-span 9.6 m), hipped ends, constant width [seen aerial; width simplified] |

## Faces
| Item | Content |
|---|---|
| Walls | red-brown brick ground floor, tan stucco above [seen] |
| Windows | recessed 1.3 m wide every 3.2 m, 3 rows; rhythm generated from wall length [inferred] |
| Bays | three-sided cream bay windows, 2 upper storeys, under gablets, every ~9.6 m on walls longer than 9.6 m [seen; modelled as a box with a flat glazed front; positions inferred] |
| North and end faces | same kit [inferred] |

## Entrances
- Main: OSM entrance=yes at (-20.6, -7.1), S face of the middle wing, u 1.7 on the old south edge (merged with the next collinear edges) [osm_paths.json position; node id not fetched, Overpass blocked]. Gabled porch on two columns over a recessed double door, 2 steps [seen UCalgary/OL twin; steps, widths inferred]. Replaces the old inferred spot (-6, -7.1). Camera `ent_s`.
- Private: OSM entrance=yes access=private at (41.2, -7.1), SE corner; single solid leaf, shifted 0.2 m onto the wall [osm position; look inferred]. Camera `ent_service`.
- Skipped: OSM entrance=yes access=private door=hinged level=0 at (-52.8, -46.9): 19 m outside the footprint.

## Known gaps
No eye-level free photo of GL; no Street View. Porch columns are square (round on the real one), bays are boxes, window rhythm not matched to the real bays. Notch and courtyard walls use the same kit.
