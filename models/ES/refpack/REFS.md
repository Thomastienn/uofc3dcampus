# ES reference pack

**Current state: section "Facade round 2026-12-21" at the end.** Where an older section differs (storey heights, podium outline,
facade, W entrance, colours), that section is right.

Earth Sciences, University of Calgary, 844 Campus Place NW (building 22), completed September 1972
(UCalgary facilities page). Architect not found. Cream/beige precast tower with a two-storey podium
on its south side; Science B abuts the podium to the south.

Marks: **[seen]** = visible in a listed photo, **[plan]** = from the floor plans in `plans/`,
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/539325873
(51.0801386, -114.1290711). z = 0 is the F01 floor.

## Photos

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/ref1_daderot152.jpg | CC0 | Tower from the NE across Campus Place (bus stop): E face left, N face right [inferred: a NW view is geometrically identical] | Full-height tower to the ground, storey bands, central projecting rib on each face, dark vertical joints |
| ../refs/ref2_daderot153.jpg | CC0 | Close-up of a stair rib at the base with the "EARTH SCIENCES" sign | Rib with small windows and stacked ledges, punched window rows, ground-storey glazing |
| ../refs/ref3_jgcab_sw.jpg | CC BY-SA 4.0 | From the SW, ~130 m: W face left, S face right, podium lower right (partly hidden by ICT and trees) | Blank cream core rising above the roof, projecting stack of dark-glazed bays on the S face, dark mechanical penthouse, 2-storey podium |
| view_only/uc_hero.jpg | all rights reserved | E face from Campus Place, low | Central rib with blue-grey glazing each storey, tower runs to the ground |
| view_only/we.png | all rights reserved | Podium / ICT side, ground level | Podium precast piers and windows |
| view_only/vo_esri_z19.jpg | all rights reserved | Roof (orthophoto; the tower roof leans ~14 m WNW) | Flat roof, dark penthouse box west of centre (P1), core at the S edge, podium flat roof, sunken areaway at the NE corner |

## Massing

- Footprint: OSM way/539325873 (3000 m2). Plan outlines match OSM in size but sit 0.6 m east of it
  (footprint IoU 0.90); build.py shifts them 0.6 m west (`DX`). [plan]
- Tower F01-F10: 43.3 x 43.0 m square, x -24.4..18.9, y -1.8..41.2, with 1.3 m stair ribs at the
  middle of the E and W faces and a 1.2 m bump at the middle of the N face. [plan, seen ref1/ref3/hero]
- Podium F01-F02: x -24.4..18.8, y -28.0..-1.8, flat gravel roof. [plan, seen ref3 + Esri]
  Entrances in the joint y -7.3..-2.0 on W and E; small E vestibule (OSM). [plan; canopies inferred]
- F01 link south of y -28: part of Science B's OSM footprint, so not modelled here. [plan]
- South core above the podium: wide part x -10.5..4.9, y -4.4..1.4, rising 6.6 m above the roof
  (P2 level) with a dark louvre band at the top; narrow front stack x -5.3..-0.3, y -8.4..-4.4 with
  dark glazing each storey, 2 m above the roof. [plan, seen ref3; heights inferred]
- P1 mechanical penthouse x -14.4..0.2, y 1.4..33.1, 4.2 m, dark ribbed cladding. [plan, seen ref3 + Esri; height inferred]
- B1 / plinth [lidar, ground-fit 2026-12]: F01 is at world 1.55 (data/floor_levels.json), = LiDAR datum
  + 4.36. The 1 m DTM falls from -0.6..-0.8 (W and N faces) to -4.4..-4.6 on the E side (Campus Place,
  under the BR_ES_MS bridge) and -4.3 at the open E end of the podium S face. B1 floor -4.4, walls down to
  -4.8. E-facing walls: B1 storey with the punched rows of the floors above (ref1: rows run to the base,
  base itself hidden by trees) [inferred]; other walls: plain cream precast base, mostly buried. E
  vestibule (bridge landing) gets a plain B1 base [inferred]. The NE areaway (B1 plan to x 28.7) is not modelled.

## Heights

Storey count from the plans (B1, F01-F10, P1, P2). Heights: F01 4.5 m, F02 4.5 m (podium roof 9.0
[lidar 9.0]), F03-F10 3.95 m, roof 40.6 m [lidar 40.7], parapet 0.8 m, penthouse roof 46.4 m [lidar],
core top 47.2 m [lidar ~46.7-47.4]. Earlier [inferred] values were F02 4.1, roof 40.2, penthouse 44.4. Camera fits do not pin the storey
height: ref3 (4 roof points, rms ~7 px) prefers slightly taller, ref1 (rms ~24 px) slightly shorter.

## Materials

- Tower and podium: warm cream precast with rows of narrow punched windows; shown with
  `precast_punched_25` tinted beige (0.95, 0.89, 0.80). [seen]
- Dark vertical joints at the quarter points of each main face. [seen ref1/ref3]
- Stair ribs: blue-grey glazing each storey (`glass_pale`). [seen hero, ref1]
- Core: `cream_precast` with a `louvre_mech` band; stack glazing `curtain_grey`. [seen ref3]
- Penthouse: `ribbed_metal` tinted dark. [seen ref3]
- N face and E face details at ground level, podium W and S faces: [inferred] same as the seen faces.

## Archkit remodel (2026-12)

Rebuilt on archkit (`build.py`; old modelkit script in git history). All facts above kept.
- Facade: strip-window row per storey (sill +1.15, head +2.65 above each floor; glass `cf_glass_dark`
  recessed 0.18), thin fins every ~1.6 m, projecting sill ledges, dark joints at the quarter points of
  the long faces. [seen ref1, ref2; row geometry and fin pitch inferred]
- Podium: same rows, F01-F02 4.5 m. B1 row on the E-facing faces only; walls run to z -1.0 on the buried W/N/S sides.
- Ribs: `cf_glass_blue` window per storey with ledges [seen hero, ref2]; N bump blank [inferred].
- Core / stack / P1: as above; core louvre band `cf_ribbed_dark`, stack glazing `cf_glass_dark`.
- Materials (8): precast_cream (tint 0.92, 0.88, 0.83), glass_dark, glass_blue, mullion_bronze, trim_dark, concrete_grey, ribbed_dark, roof_gravel.
- Budgets: see meta.json (hi 13.2k tris, md 2.4k, lo 0.9k).

## Entrances (ak.entrance)

| Entrance | OSM | Look | Camera |
|---|---|---|---|
| W podium, y -7.3..-2.0: 4 leaves, transom, flat canopy beam 2.2 m out, 4 steps to grade -0.7 | nodes (-29.9,-7.7), (-30.0,-1.5) lie 5.5 m W of the wall and bracket it; position [plan 01, OSM] | [inferred] (no eye-level ref: Street View blocked by trees and ICT, no photo found; old build had a storefront with a canopy beam) | ent_w |
| W stair rib, y 18.3..21.1: one pair of dark glass doors, dark frame, dark transom panel, shallow 0.3 m recess, flat path at grade -0.7 (no steps, no rails), cream slab 0.5 m out above, tall dark pier left, short beige pier right, low blocks at the base | node (-24.3, 18.2) on the OSM W line [OSM] | [seen sv 2026-07] (sv_W4, sv_W4_zoom, view-only); door leaf width/exact heights [inferred] | ent_rib; sv_W4, sv_W4_zoom (renders/view_only/) |
| E vestibule (bridge landing to MS), E face: 1 pair, flush at z 0 | OSM footprint bump x 19.4..21.4, y -7.3..-2.0; no entrance node [plan 01] | [inferred] | ent_e |

Not modelled: OSM node (26.0, 21.9) entrance=service access=no (NE areaway); node (-17.0, -39.4) is Science B's.

## Photo check 2026-12 (sv Jul 2026 view-only, commons daderot152/153)

- Wall colour: grey-beige precast, greyer than the old cream; tint now (0.80, 0.76, 0.72). [seen commons daderot152/153, sv]
- Window rhythm: strip rows with thin deep fins; fin pitch now ~1.3 m (was 1.6). [seen commons daderot153]
- Rib: per storey projecting precast box (alternately deeper), 3-pane blue-grey glazing, capped ledge, dark fluted panel
  between (`cf_ribbed_dark`). [seen commons daderot153]
- "EARTH SCIENCES": dark bar with white letters, about 3 x 0.5 m, on the N stair rib over the F02 window. [seen sv 2026-07, commons daderot153]
- W rib door: see table above. [seen sv 2026-07]
- Still [inferred] (no photo): W podium 4-door entrance (leaves, canopy, steps); E vestibule 2-door entrance; E
  service door node (26.0,21.9) (not modelled); node (-17.0,-39.4) (not ES); E, N, S face window rhythm and base
  details; roof colour (ref3/Esri only).

## Facade round 2026-12-21

New sources: Street View Jun/Jul 2026 of the S and E faces (view_only/sv_S_*.png, sv_E_*.png, see SHOTS.md) and the City aerial of Sep 2026
(local/remodel/aerial_2026/ES.jpg). They show the same facade as the 2013 and 2016 photos, so daderot152/153 (2013-09-20) and jgcab_sw (2016-08-24)
stay valid for the details.

- **Storeys**: F01 is 5.05 m, F02-F10 3.95 m; podium roof (9.0) and tower roof (40.6) do not move. [seen daderot153: window rows 197 px apart between
  F01 and F02, then 138; seen sv_W4 2026: 84 to 57 px; lidar: the link roof lies at 5.08]
- **Outline**: the podium proper starts at y -7.3. Between it and the tower: a joint with its roof at 5.05 at the W and E ends (x -24.4..-18.7 and
  13.1..18.8) and at 9.2 in the middle, with two glass lean-tos rising to the core. [seen aerial 2026, jgcab_sw, sv_W4 2026; plan 02 cut-outs]
  Skylight height 2 m [lidar 10.8 at (-12, -6)], pane size about 1.4 m [seen aerial 2026].
- **Half face** (W, N, E; 19.6 m from corner to rib): corner pilaster 1.4, slot 0.5, bay 7.6, slot, pilaster 1.2, slot, bay, slot, rib.
  [seen daderot152 N and E, daderot153, sv_W4 2026 W, sv_E_base 2026 E]
- **Bay**: 3 + 3 windows with a narrow pane between, each split by a dark bar; glass 0.3 m back; fins 0.2 m; sloped sill on a lip; plain strip;
  proud 1 m spandrel over the windows. [seen daderot153, sv_E_base 2026]
- **S face of the tower**: W of the core slot, blank panel, 3 windows, slot, pilaster, slot, 2 windows [seen sv_S_tower 2026]; E of the core slot,
  3 windows, blank panel [seen jgcab_sw 2016], slot at the SE corner [seen sv_S_tower 2026].
- **Ribs**: boxes 1.3 m out, dark cap, 4 panes, fluted dark panel (1.5 m high between F01 and F02, 0.4 m above) [seen daderot153]. N rib added
  [seen daderot152]. The W rib has its windows about 1 m above the rows beside it (stair landings) [seen sv_W4 2026]; its top two boxes [seen
  sv_S_tower 2026, sizes inferred].
- **Core**: dark louvre panels between piers at the top, stack of boxes 4 m out with two more boxes above F10. [seen jgcab_sw, sv_S_tower 2026; lidar 43.9]
- **Podium**: W face two bays with the tower's pattern [seen jgcab_sw]; E face [2 windows seen sv_E_base 2026, rest inferred]; S face [W end seen
  jgcab_sw, rest inferred]; N face above the joint plain with a slot near the W corner [seen sv_W4 2026], E one inferred.
- **Roofs**: grey-tan gravel everywhere, the penthouse roof too (it was dark), pale coping, dark roof joints, vents. [seen aerial 2026]
- **W entrance**: the doors are in the glass link to ICT, on its S face (two white-framed pairs, seen sv_S_link 2026) and N face (sv_W4 2026).
  The link is in ICT's OSM footprint and model, so ES keeps only the opening behind it; the old canopy and steps are gone.
  **For ICT**: that link (ICT frame x 54.1..62.9, y -13.0..-6.85) should be glass with white-grey bars, not stone block, roof at ES z 5.08.
- **Glass house** NE of the tower: a separate model, STR_HUT_ES.
- Materials (8): precast_cream (0.96, 0.95, 0.97), glass_dark, ribbed_dark (0.9, 0.8, 0.7), trim_dark, mullion_bronze, concrete_grey, roof_gravel, glass_skylight.
- Still [inferred]: E vestibule doors, podium S face behind the trees, joint W and E walls.
