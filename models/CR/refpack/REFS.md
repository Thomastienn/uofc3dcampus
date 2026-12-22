# CR (Crowsnest Hall) reference notes

**Remodel 2026-12-21** (newest photo wins). Every window, band and end bay is now measured on rectified photos:
| What changed | Photo, date |
|---|---|
| South slab, south face: wide (2.0 x 1.15 m) and tall (1.55 x 1.5 m) windows, tall ones shifted between even and odd storeys; rust strips only as high as the windows, in a dark grey projecting frame | [seen sv_main_ramp, sv_S_e, Jul 2026; ref1 2017 agrees] |
| North slab, north face, storeys 1-8: same kit, own table; storeys 9-10 cut off in the photos | [seen sv_Nfar, sv_Nface_w, sv_Nexit, Jul 2026]; 9-10 [inferred] |
| North slab, south face: x > 18 measured, the rest repeats the rhythm | [seen ucalgary_hero_2025]; west part [inferred] |
| South slab, north face: x > 32 measured, the rest repeats the rhythm | [seen sv_Nface_e, Jul 2026]; west part [inferred] |
| All four slab ends: rust bay with two columns of slots, framed stair window strip, SILVER part with slots and framed rust boxes. The old tan and yellow panels were silver ones in evening sun | [seen ucalgary_hero_2025 (east), sv_Nexit Jul 2026 and aerial_2026 (west)] |
| East rust bays rise over the roof as a wedge (sloped top), not a box | [seen ucalgary_hero_2025, aerial_2026] |
| Cladding starts at z 3.15 (was 4.0) | [measured sv_main_ramp Jul 2026, ucalgary_hero_2025] |
| Undercroft: open x -23.2..30, dark columns every 6 m, 6.5 m deep [depth inferred]; closed rust parts at both ends with a grey double door (west, the N exit) and a grey service door (east) | [seen sv_Nfar, sv_Nface_w, sv_Nexit, Jul 2026] |
| Passage is an open breezeway to the courtyard beside a rust core; window in the N slab wall behind it; terrace with rail; picket rails on the ramp, which is 24 m long | [seen sv_main_zoom, Jul 2026] |
| Ground storey east of the pod: glazing with pale mullions, then rust wall with windows | [seen ref1, 2017; hidden by shrubs in 2026] |
| Roof: 4 white steel grids on the north slab, ducts and units in their real places | [seen aerial_2026, Sep 2026]; heights [inferred] except the handlers [lidar] |

Known offset: both photos of the E2 door put it at y ~23.8, under the stair window strip; it stays at the OSM node (y 21.9).
Text further down that disagrees with this table is from the older rounds.

Graduate residence north of Kinesiology. No floor plans. Marks: [seen] in a photo or aerial,
[osm] OpenStreetMap tags, [lidar] NRCan HRDEM 1 m (2020), [sat] Esri World Imagery (view only),
[inferred] deduced. Frame: origin = OSM way/265524575 vertex-mean centroid; z = 0 is the ground floor
(south passage floor), about 0.3 m above the LiDAR ground datum (1111.18 m asl; ground +0.3 N, +0.4 E,
+0.2 SW, -0.1 NW).

## Sources
- Footprint and parts: OSM way/265524575 (parts way/1327696207 north, 1327696217 south, 1327696215 link,
  380337684 pod), ODbL. Slabs are simplified to rectangles (OSM rings carry sub-metre jitter) [inferred choice].
- Heights: `lidar_heights.py CR` (view-only output in refs/view_only/lidar*). The old build used OSM tags only.
- ref1_cr_s.jpg: KartaView 149689197, 2017-10-23, CC BY-SA 4.0 (committed). Camera hand-placed (GPS 24 m E, 72 m S).
- View only, nothing stored: UCalgary Crowsnest Hall page hero photo (both slabs from the SE); Esri World
  Imagery z20 (roofs, link, pod); KartaView 105705957 and 51943522 (colour cross-check); Apple Look Around
  from Collegiate Blvd (south passage, ramp). Not re-viewed in this remodel: those facts are carried from the old notes.

## Massing (z above the ground floor)
| Part | Old build | Now | Source |
|---|---|---|---|
| North slab 65.7 x 14.4 m | 11 levels, tag 40 m; 4.0 + 10 x 3.3 + 1.0 parapet = 38 m | ground storey 4.0, 10 x 2.86, roof deck 32.6, parapet to 33.6 | levels [osm]; deck [lidar 32.9 - 0.3]; the OSM 40 m tag is not borne out |
| South slab 66.5 x 14.5 m | 7 levels, 25 m; parapet 24.8 m | 4.0 + 6 x 2.9, roof deck 21.4, parapet to 22.4 | levels [osm, seen 7 window rows]; deck [lidar 21.7 - 0.3] |
| East orange bays (3.6 x 6 m, seam roof) | +2.0 m over the parapet | N top 35.4, S top 24.2 | [seen sat]; tops [lidar 35.7, 24.5 minus 0.3] |
| Link (1 level) | 5.0 m | roof 4.0 + 0.3 parapet | levels [osm]; [lidar 4.3-4.4] |
| Pod (1 level) | 4.8 m | roof 4.1 + 0.3 parapet | [lidar 4.4] |
| Roof gear | ducts, air handlers, screen frames | ducts and 4 units on each slab, handler 3.4 m (N) / 2.4 m (S); box on the link bump to 7.7 | positions [seen sat]; heights [lidar cells 33-36.5 N, 23.4-24 S]; shapes [inferred]; screen frames left out |

LiDAR top 37.2 m (99th pct 36.9) is above the orange bay: not modelled (tallest rooftop unit or a tree). The link bump
(x 1..5, y 4..16) reads 7.7 m: modelled as a 3.6 x 4 m box [inferred shape].

## Faces
| Face | Content |
|---|---|
| South slab, south | silver panels, 1.5 m windows on a 3.45 m bay (green or blue-grey glass, ~45 % green), orange-brown accent bands copied bay by bay from ref1 (SEEN table), red-orange ground floor with 3.8 m glazing groups [seen]; ground glazing positions approximate |
| N slab south, both north faces | same materials [seen UCalgary hero for N slab south]; band positions [inferred] |
| East ends | south to north: light strip, orange bay with slot windows, butter-yellow window column, tan panels with orange boxes (storeys 2, 3, top), red base, end door [seen UCalgary hero] |
| West ends | mirror of the east ends [inferred; only a red strip is visible in the aerial] |
| Link, pod | green glass below silver / dark-grey panels [inferred]; the pod's south fascia carries its red tab and "Campus Food Hub" [seen sv_main_ramp, Jul 2026] |
| Roofs | parapet, ducts, air handlers, orange east bay roofs [seen sat] |

Windows sit 0.1 m back with reveals and projecting concrete sills (hi). The old build's pale window frames and the
light surround of each band are not modelled.

## Entrances (OSM nodes by position; Overpass blocked, no node ids)
| Door | Position (osm_paths.json) | Model | Look |
|---|---|---|---|
| Main: south passage | back wall x -21.6..-19.6, y -16.8 (steps way/990215701 at x -24.9..-23.2, y -26.5..-22.9) | pair of 0.9 m glass doors, transom, opener post, 0.25 m recess in the rust wall | [seen Look Around]: open ground passage at the south slab SW corner, two round front columns, brown back wall with a door west of the middle column, glazed east of it, ramp with top and bottom rails on both sides; passage depth 5 m, ramp length/width, step count, leaf count [inferred] |
| Ramp | x -21.6..-19.4, y -42..-21.84, foot -0.97 m [lidar] | sloped concrete block, rails, posts every 2 m | [seen]; pickets, planting bed, lamp post left out |
| W exit | node (-23.0, -17.2) `entrance=exit` | single opaque leaf, back wall x -22.75..-21.65 | position [osm, snapped into the passage]; look [inferred] |
| E1 | node (43.8, -14.8) `access=private` | glass pair, S slab east end, centre of the rust base | [seen UCalgary hero end door] |
| E2 | node (36.7, 21.9) `access=private` | same, N slab east end | position [osm]; look [inferred from E1] |
| N exit | node (-24.0, 30.5) `entrance=exit` | single opaque leaf, N slab north face | [inferred] |

The low link and pod have no OSM entrances.

## Street View review (Jul 2026, view only; refs/view_only/SHOTS.md, nothing committed)
- [seen sv Jul 2026] Main passage: dark red-brown back wall and flush dark red-brown door pair (model: opaque DOOR leaves,
  no green glass), 2 round pale concrete front columns, long straight ramp with grey steel rail and balusters, steps with
  rail at the ramp's west. View cameras `sv_main_zoom`, `sv_main_ramp` (renders/view_only/).
- [seen sv Jul 2026] N slab north face: ground storey is an open column undercroft (parking), columns ~every 5 m, recessed
  red-brown wall. Model builds it (`undercroft`, 3 m deep) with the N exit door in the back wall.
- [seen sv Jul 2026] Upper faces: grey/silver panels, grey-framed teal windows, rust bands in 2-5 window runs: match the model.
  Pod: dark grey fascia matches; the terrace east of the passage (red chairs) is not modelled.
- Still [inferred], no photo: E1 and E2 east end doors (no Street View within 30 m, no free photos), W exit door look
  (too small), N exit door leaf, passage depth, step count, terrace, west end design.

## Known gaps / inferred
Everything marked [inferred] above; accent-band positions on five of six long faces; west-end design; no eye-level
photo of the east or north faces in the repo (cmp only against ref1). The lo tier merges to silver, blue glass and
grey roof. Old placement note: the viewer stood the model on terrain at its origin (old ground_floor_z -1.25 m);
new z = 0 is the floor, not the terrain.
