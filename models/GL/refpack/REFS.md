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
| Walls | tan stucco above [seen]; W wing brown brick ground floor [seen sv]; middle wing (long low dark-framed glazing) and E wing ground floor brown-stained wall [seen sv, modelled in dark bronze]; N and E faces [inferred] |
| Windows | recessed 1.3 m wide every 3.2 m, 3 rows; rhythm generated from wall length [inferred] |
| Bays | three-sided cream bay windows, 2 upper storeys, under gablets, every ~7.5 m on walls longer than 7.5 m (W face rhythm 7-8 m [seen sv]; modelled as a box with a flat glazed front; positions inferred) |
| North and end faces | same kit [inferred] |

## Entrances
- [seen sv Jun/Aug 2026] = Google Street View UC Geospatial photospheres, view-only (refs/view_only in main checkout, notes in SHOTS.md): main porch ~3 m, slim brown posts, dark brown pitched roof, cream gable with semicircular arch panel, dark glazed double door, level walkway (no steps, no ramp); E door has a hipped dark-tile canopy ~3 m out on one square concrete column, deep alcove, 2 dark glazed leaves, no steps. Both modelled so. cmp: renders/view_only/cmp_sv_ent{Main,Svc}.jpg (not committed).
- Main: OSM entrance=yes at (-20.6, -7.1), S face of the middle wing, u 1.7 on the old south edge (merged with the next collinear edges) [osm_paths.json position; node id not fetched, Overpass blocked]. Gabled porch on two columns over a recessed double door, no steps [seen sv]; arch panel [seen sv]; widths [inferred]. Replaces the old inferred spot (-6, -7.1). Camera `ent_s`.
- Private: OSM entrance=yes access=private at (41.2, -7.1), SE corner; real entrance: hipped canopy, square column, 2 glazed leaves [seen sv]; shifted onto the wall [inferred]. Camera `ent_service`.
- Skipped: OSM entrance=yes access=private door=hinged level=0 at (-52.8, -46.9): 19 m outside the footprint; not seen in photos.
- Still [inferred]: door hardware, transoms, N/E faces, NE wing, bay count/positions.

## Known gaps
No free photo of GL; Street View only as UC Geospatial photospheres from ~25 m S/W (no N face, E face, NE wing seen). Bays are boxes, window rhythm not matched to the real bays. Notch and courtyard walls use the same kit.
