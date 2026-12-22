# GL (Glacier Hall) reference notes

Upper-year residence from the 1988 athletes' village, twin of Olympus Hall (OL). No floor plans.
Marks: [seen] photo or aerial, [osm], [lidar] NRCan HRDEM 1 m (2020), [inferred].

## Sources
- Footprint: OSM way/25619419 (ODbL); 3 levels, 11.5 m [osm]. Simplified in build.py (vertices within 0.15 m of a straight line dropped).
- LiDAR (view-only): datum 1107.22 m asl, ground +0.3 m (S, E) to +0.4 m (W, N); roof levels 10.7-11.5 m above datum, so ridge ~11.3 m above ground [lidar]. z=0 = ground floor at the main entrance, taken at ground (+0.3 m).
- UCalgary residence page hero photo, Esri World Imagery z20 (both view-only): materials, bays, gablets, porch, ridges [seen].
- ../OL/refs/ref1_ol_e.jpg (KartaView, CC BY-SA 4.0): twin building, shows porch and bays [seen]; its camera is far away, no cmp made.
- Old modelkit build (git history): ridge polyline, HALF 9.2, entrance (-6.0, -7.1) [inferred from UCalgary photo]. Replaced by the OSM door below.
- 2026-12-21 rebuild: Google Street View photospheres of Jun and Aug 2026 (refs/view_only/SHOTS.md) for the S, SE and W faces; City of Calgary aerial of 16-18 Sep 2026 (tiles z20, 0.094 m/px, data/ref/pictometry_2026) for the roof and for bays on faces no photo shows. The picture leans about 2 m to the east at roof height; positions are corrected for that. No photo older than 2026 is used for looks.

## Massing
| Item | Value |
|---|---|
| Storeys | 3 x 2.9 m [inferred from OSM 3 levels / 11.5 m] |
| Roof | one plane per side of each wing, slope 0.265, ridge 11.1 m [lidar]; the eave follows the zigzag of the walls with 0.5 m overhang, so it is 8.4-9.2 m high; hips at the S and SE ends; raised strips (0.18 m per step) at the seams [places seen aerial Sep 2026, step height inferred]. Top 11.46 m |
| On the roof | 4 dormers with dark fronts, 54 small roof windows [seen aerial Sep 2026; S dormer also sv_entMain_zoom, Aug 2026]; vents left out |

## Faces (FACE table in build.py)
| Item | Content |
|---|---|
| Bay walls | light tan brick over all 3 storeys [seen sv_entMain_zoom, sv_faceS_E, sv_faceW, Aug 2026] |
| Flat walls between | pale stucco over a tan brick ground floor [seen sv_faceS_E, Aug 2026]; SE end grey-tan stucco to the ground [seen sv_entSvc_zoom, Aug 2026] |
| Bays | three-sided, cream, own window band per storey (centre 1.7 m, 1.4 m high), 1.5 m spandrels, 3-light flat window under each, low gablet with arch panel [seen, same photos] |
| Bay positions | groups with 3.5 m and 4.8 m spacing: gablets on the aerial Sep 2026 and the photos. The third bay of the middle S wall stands behind trees [inferred from the N side] |
| Lounge | 5-light wide bay over 3 storeys in the corner of the diagonal wing [seen sv_faceS_E, Aug 2026] |
| Windows | 2-light brown sliders 1.3 x 1.2 m, cream surround 0.25 m on the stucco storeys [seen sv_entMain_zoom, Aug 2026] |
| SE wall over the canopy | one 3-light window, top storey; end wall 3 wide sliders in one column and a narrow door [seen sv_entSvc_zoom, Aug 2026] |
| N, NE, E faces and S end | bays from the aerial; windows between them [inferred], same rhythm |

## Entrances
- Main: OSM entrance=yes at (-20.6, -7.1) [osm_paths.json position]. Porch 4 m wide, 2.8 m deep, slim brown posts, cream gable with arch panel in front of a tiled lean-to roof, under the first bay; dark double door, level walk, no steps [seen sv_entMain_door, Jun 2026]. Left of it a glazed strip of small panes under a tiled skirt roof [seen, same]. Camera `ent_s`.
- Private: OSM entrance=yes access=private at (41.2, -7.1). Hipped tiled canopy 10 x 4.4 m on one square concrete post, 2 dark glazed leaves, glazed panel beside them, no steps [seen sv_entSvc_zoom, Aug 2026]. Camera `ent_service`.
- The narrow door in the SE end wall is a flat panel: no OSM node, so no entrance.
- Skipped: OSM entrance=yes access=private door=hinged level=0 at (-52.8, -46.9): 19 m outside the footprint; not seen in photos.
- [inferred]: door hardware, transoms.

## Known gaps
- No eye-level photo of the N, NE and E faces: Street View has no picture there.
- The roof is plain grey-brown; the tile courses are not drawn (no ribbed roof material in the library).
- The OSM outline of the W wing is about 1 m too far east at its E wall [seen sv_entMain_zoom against the render]; kept, the map uses it.
