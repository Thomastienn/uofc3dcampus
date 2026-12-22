# TRB (Trailer B - Math Sciences) reference pack

OSM way/119876217 (OSM height 3.5). One-storey flat-roofed portable with tan vertical-groove
siding and a dark brown roof edge. It is the object formerly listed as STR_SERVICE_MS_E in
models/_structures/INVENTORY.md.

Tags: [seen] in a photo, [osm], [lidar], [sat], [plan], [inferred].

Built on archkit (build.py). Frame: z = 0 = trailer floor = deck level, ground z = -0.8 [seen].

## Panoramas (view only, Google Street View)

| Pano id | Date | Looks at |
|---|---|---|
| BnwkcoAv3d2vwHJLHCgIZA, uU12aWz5v9aRvf1sgdaXVw | 2023-05 | west face (blank) |
| 4MRFe4k52BP6VHa7rkkUzA | 2023-05 | north face west end, door and landing |
| RDYZWuSEq-hmXs8HEbolEg | 2022-06 | east face (doors, deck, vent hood), north face |
| nwimymX_5C6Xt-8yatKK0Q, acMIObOkOc18eJaGyEtBDQ | 2022-06 | north face |

| (lat 51.08035, lon -114.12783, heading 270) | 2026-07 (UC Geospatial) | east face from about 5 m out: doors, vent hood, deck rail |

Panorama ids RDYZ.. and 4MRF.. no longer resolve in a Maps URL (2026); the 2026-07 pano covers the
same east face. In it: siding is grey-khaki vertical-rib sheet with a vertical joint trim, door leaves
and frames close to the wall colour, each leaf with one small square lite, deck and rails light grey
weathered timber, rails with many balusters [seen sv 2026-07]. Saved view-only in refs/view_only/.

## Size

- Plan 18.6 x 15.1 m [osm]. Roof 3.8 m above ground [lidar].
- Deck floor 0.8 m, windows 1.95-2.9 m [seen, about 0.3 m accuracy]. Positions along the walls
  come from panorama rays: expect about 1 m accuracy.

## Entrances (modelled with ak.entrance; OSM node ids not queried: Overpass blocks this IP)

- East main: OSM entrance=main at x 11.2 y 0.4 (osm_paths.json, edge 11, u 6.5), between the two east
  doors [osm]. Two single doors 1.0 m wide at y -0.35 and y 1.15, head 2.1 m [seen, ~0.1 m],
  khaki leaf with small white-framed lite, on a 2.5 x 3.7 m timber deck at floor level (rail on its north edge
  [seen sv_E 2026-07]), stairs east over the whole deck [seen; width from the 2023 aerial]. Wheelchair ramp: 1.2 m wide
  along the wall to y -4.75, then 1.4 m wide east at y -6.15..-4.75, railed [plan: aerials 2023, 2025, 2026-09];
  its slope and foot are [inferred]. The old straight ramp at y -1.3..0 is not in the aerials: removed. Camera ent_E.
- North west: single door 0.95 m wide at x -5.65 on a 1.15 x 1.95 m deck (rails north, west) with
  stairs running along the wall [seen]. Deck now x -7.1..-5.0 [seen sv_N 2026-07, aerial 2025]. Camera ent_N.
- South west: deck at x -6.55..-4.2 with stairs west, no door added [inferred from aerial and OSM].
  Camera ent_SW.
- Second OSM entrance node (x 19.1 y -21.2, entrance=yes) is 16 m from the footprint: not this building.
- Left out: opener posts, canopies (none seen).

## Faces

- North: six white-framed windows in three pairs, 1.3 x 0.93 m, two sashes of 2 x 3 panes, z 0.9-1.83, centres x 7.8,
  6.15, 2.6, 0.95, -2.45, -4.1 [seen sv_N 2026-07, solved with camera sv_N, about 0.3 m; were 1.6 m too far west]. Two small
  white grilles in the skirt at x 6.75 and -2.1. Seams at z -0.2 and 0.8 as on the east. Stairs with dark treads rise along
  the wall to the west end [seen sv_N_door]. The NW door leaf, frame and landing are hidden by a tree [inferred].
- East [seen sv_E, sv_E_b 2026-07]: khaki corrugated sheet (0.15 m) over the whole face, seams at z -0.2 (skirt top) and 0.8,
  plain skirt below, module joint at y 4.2, dark downpipe at y 2.73, smooth pale grey hood with a quarter-round front at
  y 6.35-6.92, z 1.87-2.58, small box under it, flat wall light, brown door plate (left blank).
- West: blank siding [seen sv 2023-05, no longer resolves; the 2026 pano does not cover it].
- South: not visible in any panorama. Blank [inferred]. The south-west landing and stairs are
  from the aerial view and the OSM outline; no door is added above them.
- Roof edge: brown band 0.4 m, 0.08 m proud, thin pale lip on top [seen sv_E, sv_N 2026-07].
- Roof: white membrane in three modules, raised joints at y 4.2 and -3.2, two dome vents at x -1.4, small vents at the NE and
  SE corners [aerials 2025, 2026-09]; cream air conditioner at (9.6, 5.9), 0.65 x 0.65 x 0.95 m [seen sv_E 2026-07 + aerial].

## Left out

Yellow bin, parking sign, lamp post, trees.

## Massing table

| Part | Value | Tag |
|---|---|---|
| Body | rectangle x -7.4..11.2, y -7.3..7.8 (OSM way without its three stair bumps) | [osm] |
| Roof | 3.8 m above ground = z 3.0, flat | [lidar] |
| Deck / floor | 0.8 m above ground | [seen] |
| Windows (N) | 6 x 1.3 m in 3 pairs, z 0.9-1.83; centres x 7.8, 6.15, 2.6, 0.95, -2.45, -4.1; ~0.3 m | [seen sv 2026-07] |
| Vent hood (E) | 0.57 wide x 0.71 high x 0.4 m deep at y 6.35-6.92 | [seen sv 2026-07] |
| Roof unit | cream air conditioner 0.65 x 0.65 x 0.95 m at (9.6, 5.9) | [seen sv 2026-07 + aerial] |
| Roof vents | dome vents (-1.35, 6.0), (-1.4, -5.2); small ones at the NE and SE corners | [aerial 2025, 2026-09] |
| Deck rails | 1.0 m, flat 0.09 m balusters every 0.2 m [seen sv_E 2026-07]; 0.12 m legs [inferred] | |

Materials: stucco (tinted khaki; also band and downpipe), concrete_ribbed (tinted khaki: the corrugated sheet),
concrete_board (tinted grey: timber), trim_white (frames, hood, units), glass_dark, roof_white.

## Review cameras

MK_GROUND=-0.82 with MK_CAMS=ent_E,ent_N,ent_SW,sv_E,sv_N (stairs sit below the default -0.02 ground). ent_E_before_after.jpg
shows the first remodel, not this one.

## Still [inferred]

NW door leaf and landing (tree hides it), west and south faces (no photo from 2020 or later), the south-west deck and stairs,
south end of the east face, ramp heights and foot, groove spacing on N/S/W.

## View-only check (2026-07 pano)

Cameras `sv_E` and `sv_N` in build.py, solved on wall corners, roof seam and height; they sit 11.7 and 16.1 m apart as the
pano lat/lon say. Doors, joint, downpipe, hood, rail and windows agree. `vo_top` against data/ref orthophoto_2025.
