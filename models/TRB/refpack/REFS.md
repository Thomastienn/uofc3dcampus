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
  tan leaf with small lite, on a 2.1 x 3.6 m timber deck at floor level, 4 stairs east (y 0.1..2.3,
  run 0.425, rise 0.16), railed plank ramp south-east (y -1.3..0, 4.2 m long, length approximate:
  trees hide its foot) [seen]. Camera ent_E.
- North west: single door 0.95 m wide at x -5.65 on a 1.15 x 1.95 m deck (rails north, west) with
  stairs running along the wall [seen]. Camera ent_N.
- South west: deck at x -6.55..-4.2 with stairs west, no door added [inferred from aerial and OSM].
  Camera ent_SW.
- Second OSM entrance node (x 19.1 y -21.2, entrance=yes) is 16 m from the footprint: not this building.
- Left out: opener posts, canopies (none seen).

## Faces

- North: six white-framed windows in three pairs, 3 x 3 panes, white grid and sills, about 1.1 x 0.95 m,
  centres x 6.4, 4.9, 1.6, 0.1, -2.9, -4.4 (about 1 m accuracy) [seen sv 2026-07 sv_N]. Stairs with dark
  treads rise along the wall to the west end [seen sv 2026-07 sv_N_door]. The NW door leaf, frame and
  landing are hidden by a tree: door at x -5.65 and its look [inferred, from 2023 notes]. Two small
  low grilles at the wall foot not modelled. Wall: tan grooved board, dark brown roof band [seen].
- East: two doors on a railed deck with stairs [seen]. Leaves and frames grey-khaki like the wall, thin dark
  frame edge, one small white-framed lite centred in the upper third, no transom, no canopy [seen sv 2026-07
  sv_E]. Siding vertical corrugated sheet, khaki, vertical joint trim at y about 4.3, lighter horizontal band
  about 0.55 m above ground, dark downpipe at y about 2.7, one grey vent hood high at y 6-6.9 [seen sv 2026-07].
  The old second hood (y -6) was not in frame: dropped [inferred absent]. Small wall boxes, room plate: left out. A railed ramp leaves
  the deck eastward [seen]; its length is approximate because trees hide its foot.
- West: blank siding [seen sv 2023-05, no longer resolves; the 2026 pano does not cover it].
- South: not visible in any panorama. Blank [inferred]. The south-west landing and stairs are
  from the aerial view and the OSM outline; no door is added above them.
- Roof edge: dark brown band 0.3 m, 0.08 m proud [seen sv 2026-07]. North/south/west grooves every 1.22 m [inferred spacing]; east face ribs every 0.15 m [seen].
- Roof: flat white membrane, small silver dome vent near (3, 7) [seen sv 2026-07 sv_N], other vent [seen from above]; black unit near the north-east corner
  [seen, position approximate].

## Left out

Yellow bin, parking sign, lamp post, trees.

## Massing table

| Part | Value | Tag |
|---|---|---|
| Body | rectangle x -7.4..11.2, y -7.3..7.8 (OSM way without its three stair bumps) | [osm] |
| Roof | 3.8 m above ground = z 3.0, flat | [lidar] |
| Deck / floor | 0.8 m above ground | [seen] |
| Windows (N) | 6 x 1.1 m in 3 pairs, z 1.15-2.1; centres x 6.4, 4.9, 1.6, 0.1, -2.9, -4.4; ~1 m accuracy | [seen sv 2026-07] |
| Vent hood (E) | 0.9 x 0.7 m x 0.4 deep at y 5.95-6.85 (z 1.95-2.65) | [seen sv 2026-07] |
| Roof unit | black/grey, x 9.1-9.8, y 5.1-5.8, 0.9 m, near NE corner | [seen from above, position approximate] |
| Roof vent | 0.45 m square, 0.35 m, at (-2.2, -4.8) | [seen from above] |
| Deck legs, rails | 0.12 m legs, 1.0 m rails, balusters every 0.45 m | [inferred] |

Materials: stucco (tinted tan) siding, cedar (tinted grey) timber, trim_dark roof edge, trim_white
frames, glass_dark, roof_white, rooftop_mech.

## Review cameras

Render ent_* from TRB.blend with the ground plane moved to z = -0.82 (stairs sit below the default
-0.02 ground). Committed: renders/overview.jpg, renders/ent_E_before_after.jpg (old model left, new
right). View-only cmp with the 2026-07 pano: renders/view_only/ (not committed).

## Still [inferred]

NW door leaf/landing (tree hides it), exact window x on the north face, west and south faces
(no coverage), the south-west deck and stairs, south end of the east face (second hood assumed
absent), deck leg/rail details, groove spacing on N/S/W, roof unit positions.

## View-only check (2026-07 pano)

Camera `sv_E` in build.py (heading 270, vfov 80; position set by eye, about 5 m east of the face):
renders/view_only/cmp_sv_E.jpg (not committed). Doors, joint, downpipe, hood, rail agree.
