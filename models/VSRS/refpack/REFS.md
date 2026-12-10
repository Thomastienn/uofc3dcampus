# VSRS reference pack

Veterinary Science Research Station, Faculty of Veterinary Medicine, University of Calgary,
Spy Hill campus (11481 85 St NW). Animal housing and research facility. One storey with a
pitched-roof attic; F02 holds only attic plant rooms and catwalks (the "V" rooms).

Sources: `refs/SOURCES.md`. No committable photo exists, so there is no committed cmp. The
view-only comparisons are `renders/view_only/cmp_vo1_hero.jpg` (entrance photo) and
`renders/view_only/cmp_vo_b20.jpg` (top-down render vs the Bing z20 aerial); neither is committed.
Pass 2 searched UCalgary, vet.ucalgary.ca, news, YouTube, Bing Images, KartaView and the web:
the only ground-level photo of this building online is the UCalgary hero (entrance, SE).
Roof, footprint and ridge positions come from two independent aerials (Bing and Google z20,
0.094 m/px), overlaid on the OSM ring in the model frame.

## Frames and placement

- Model frame: OSM way/307470166 vertex-mean centroid, lat/lon 51.158274, -114.214692.
- F01 outline vs OSM IoU 0.91, plan footprint vs OSM 0.962, centroid offset 0.3 m: placement
  is good, no correction. The OSM ring overlays both aerials to within ~0.5 m.
- The wing grid is rotated -4.2 deg from model +X (OSM edges, confirmed on the aerials); the
  east cross-gable bump is drawn on model axes in OSM and modelled that way.

## Massing

| Item | Value | Status |
|---|---|---|
| Footprint | OSM ring (F01 outline agrees, aerial overlay agrees) | [plan] [seen] aerial |
| Storeys | 1 above ground, flat site | [seen] entrance photo; aerial shows no exposed basement |
| Wall top / eave | 4.3 m (entrance storefront 2.3 m scale, camera 1.5 m) | [seen] |
| West wing roof | gable, ridge E-W at local y -3.9 (aerial: N slope 14.4 m, S slope 16.4 m) | [seen] aerial |
| North wing roof | one gable ridge line at local x -0.2 over both parts (aerial); the wider lower part (east wall steps out below y 31) has a flatter east slope | [seen] aerial |
| Wing ridge height | 7.2 m: north gable-end shadow is 1.6-1.85x the eave shadow in the Bing aerial (6.2-8.0 m) | [seen] shadow, +-1 m |
| East cross gable | ridge E-W at model y 11.5, 6.4 m, valleys meet the north wing slope near x 4 (aerial dark triangle), gable end east | [seen] aerial; height from the valley length |
| Rotunda (SE, entrance) | 24-facet low cone, centre (6.97, -12.29) = circle fit of the OSM arc, R 14.6 m, apex 6.05 m | [seen] aerial (hip lines meet at the fit centre, ~24 facets) + photo (apex height) |
| Red monitor | diagonal barn over the wing junction = F02 room 201V (10.4 x 28 m), eave 8.45 m, ridge 11.2 m (28 deg), NW and SE gable ends | [seen] photo (SE end) + both aerials; [plan] footprint |
| Monitor cupola | ridge cupola 2.9 m wide, ~24 m long (u 2.5 to L-1), red walls to 11.1 m, gable ridge 11.9 m | [seen] photo (SE end) + both aerials (long ridge box) |
| South bump (x -35..-28) | flat roof at eave height | [inferred]; aerial shows the south slope running over it |

Photo heights (pass 2, full-res 3000 px hero): horizon y 1187, camera 1.5 m; the barn SE end is
~52.6 m from the camera, so 47.1 px/m from its 10.4 m width (490 px between corner boards).
Eave y 860 -> 8.45 m, ridge y 732 -> 11.2 m, cupola top y 697 -> 11.9 m. The cone apex sits
~45 m from the camera and reads 6.0-6.1 m.

## Faces

| Face | Content | Status |
|---|---|---|
| Rotunda SE (entrance) | white vertical-rib metal walls, facets ~4.4 m; grey surround 4.4 x 2.55 m with cap; rust-framed storefront 2.9 x 2.3 m: one salmon solid leaf with small window, dark sidelights and transom, doormat, flat concrete apron | [seen sv Jul 2026 door_close] |
| Rotunda S/E arcs | white walls, one window per facet, thin white fascia under the cone; rust single steel door on the E facet at the wing seam | [seen sv Jul 2026 rot_E, door_close]; other facets [inferred] |
| West wing S, W | tan ribbed metal, no windows; S: 4 rust steel doors near the E end (u inferred +-3 m); W gable end: 1 rust door | [seen sv Jul 2026 rot_S, westwing_S, westwing_W] |
| West wing N | tan, punched windows every ~9 m | [inferred] |
| E wing E face (edge 14) | tan; white roll-up dock door in a dark recess; rust steel door with 3 steel steps and rail | [seen sv Jul 2026 rot_E]; u positions [inferred] |
| North wing W, N, E | tan (wings are tan), punched windows every ~9 m | [inferred] |
| East cross gable E end | tan gable wall | [inferred] |
| Wing roofs | grey standing-seam metal (`metal_seam` x 0.63); seams visible on both aerials | [seen] aerial |
| Rotunda roof | low facetted cone, hip lines on every facet; dark grey in the photo, light metal in both aerials, so mid grey (`metal_seam` x 0.55) | [seen] |
| Red monitor | red board siding (`neutral` x red), light metal roof (aerials); SE gable: large louvre 1.75 x 1.1 m at z 7.2-8.3, small louvre 0.66 x 1.05 m at z 9.25-10.3 | [seen] SE end; NW end [inferred] same |
| Cupola | red walls, own metal gable roof | [seen] SE end + aerial |

## Not modelled

Gable trim, corner boards and fascia, downspouts, roof vents and the vent stack beside the
monitor, the weathervane, the beige annex NE of the north wing, yellow dumpsters, teal generator, chain-link fence, dock pad and chimney stack (seen sv Jul 2026, not modelled), the different-shade panel area on the SW of
the west wing roof, sheds and equipment pads on the south side.

## Archkit remodel (hi 2007 tris, md 1755, lo 221; 6 library materials)

Old modelkit build is in git history; every height and tag above is carried into `build.py`.
Materials: walls `cf_metal_white` (white rotunda; tan wings = same material tinted (0.70,0.66,0.54) [seen sv Jul 2026]; vertical ribs lost),
roofs `cf_roof_grey` x 0.7 (wings) / x 0.6 (cone), red monitor = `cf_metal_white` x red,
monitor roof `cf_metal_silver`, window and door glass `cf_glass_dark`, surround `cf_concrete_grey`.
Simplifications: wing ridges as before (off-centre, per aerial); gable ends only where visible;
window trims are 3 cm md boxes.

### Entrances

OSM has no entrance node on this building (`osm_doors.py VSRS` lists none; Overpass not queried).

| Entrance | Where | Look | Status |
|---|---|---|---|
| Main (rotunda SE, 11481) | facet midpoint (16.55, -22.7) = OSM edge 19.1,-20.46 -> 13.96,-24.92 | rust-framed storefront 2.9 m wide, one salmon solid leaf with small window, dark sidelights, transom, doormat, 0.35 m recess with light-grey jambs, light-grey surround 4.4 x 2.55 m with cap, no canopy, no steps, flat concrete apron | [seen sv Jul 2026 door_close, entrance_SE] (view-only); position [inferred] |
| Rotunda E facet (edge 13) | single rust steel door near the wing seam, u 3.1 | [seen sv Jul 2026 rot_E] |
| E wing E face (edge 14) | rust steel door u 5.6 with 3 steel steps + rail, roll-up dock door u 1.4-3.7 | [seen sv Jul 2026 rot_E]; u [inferred] |
| W wing S face (edge 4) | 4 rust steel doors u 7, 8.8, 10.6, 14 | [seen sv Jul 2026 rot_S, westwing_S]; u [inferred] |
| W gable end (edge 27) | 1 rust steel door u 5 | [seen sv Jul 2026 westwing_W]; u [inferred] |
| Others (animal/service doors) | none visible in any photo | not modelled | [inferred] |

Camera `ent_se` (eye level, 11 m out). Before/after: `renders/cmp_ent_before_after.jpg` (left new,
right old model, same camera). Hero cmp: `renders/view_only/cmp_vo1_hero.jpg` (not committed).
