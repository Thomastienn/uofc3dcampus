# HRIC reference pack

Health Research Innovation Centre, University of Calgary Foothills campus, 3230 Hospital Drive NW
(opened 2011). Long lab bar with interstitial service floors, a tall skylit atrium on its east side
that links it to the Heritage Medical Research Building (HMRB) and the Health Sciences Centre (HSC),
and a small SE annex. The glass Cal Wenzel Precision Health Building (CWPH, formerly TRW) stands
to the west; it is a separate building and is not modelled here.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor plans
in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/487856208
(51.0664767, -114.1352416). `build.py` also uses a slab frame: s along the long axis (63.7 deg from
east, toward NNE), t across it toward ESE, origin at OSM vertex (-36.27, -20.07) on the west face.

## Photos

Committable (`../refs/`, see `../refs/SOURCES.md`):

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ref1_qyd.jpg | CC BY-SA 3.0 | W, very far (Cougar Ridge, ~5 km) | HRIC roofline just above the CWPH roof, row of lab exhaust stacks on the roof. HRIC walls hidden by CWPH |
| ref2_atrium_walli.jpg | Public domain | Atrium interior, looking along the bar east wall | Grey metal panels with window groups, ~5 storeys below the skylight |
| ref3_atrium_awalli.jpg | CC BY-SA 3.0 | Atrium interior, fisheye | Long linear skylight, tree columns, atrium height |

View only (`../refs/view_only/`, gitignored):

| File | Face / viewpoint | Features |
|---|---|---|
| vo_ucalgary_hero.jpg | **N end + W face**, from NNW at ground | Glass curtain-wall north end (wraps ~8 m onto the W face), then ~12 m of grey panel with strip windows, then horizontal glass bands to the south; ground colonnade under the glass bands; HMRB (brown precast) at left, CWPH (white panels) far right. 10 equal bands above ground |
| vo_ucalgary_atrium.png | Atrium interior | Same as ref2/ref3 |
| vo_superplastisizer_2399694163.jpg | W face (construction, 2008) beside CWPH | Long glazed bands, green-tinted glass |
| vo_superplastisizer_2399694167.jpg | W face close-up (construction) | Green curtain wall, horizontal band at every level, grey panel bay |
| vo_hunterdouglas_4721003790.jpg | CWPH, not HRIC | Used only to tell CWPH (7 levels) apart from HRIC |
| vo_esri_aerial_z18.jpg | Roof (aerial) | Tan ballast roof, two long skylight strips over the atrium, small roof boxes |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| N end | 0 | 1 (hero) |
| W | 1 (ref1, roofline only) | 3 |
| E (above atrium) | 2 (interior, ref2/ref3) | 1 |
| S end | 0 | 0 |
| Roof | 1 (ref1, stacks) | 1 (aerial) |

Searched: Wikimedia Commons (full-text, Category:University of Calgary, Buildings of the University
of Calgary, Foothills Medical Centre), Flickr search, UCalgary facilities pages, web search
(architect and contractor not found; PCL hoarding visible in a construction photo). Openverse
returned HTTP 429 (Cloudflare) and was not used.

## Plans (`plans/`)

Source: `data/HRIC.json` (UCalgary wayfinding). All 13 levels are **raster_only**: no vector
outline, so no IoU. The rasters sit on the OSM ring with no visible shift (the plan's west face,
north tip and C-wing match the red OSM line within ~1 m), so no offset correction was applied.

Levels: B1, B1A (below ground), G1, G1A, 01, 01A, 02, 02A, 03, 03A, 04, 04A, P1. The xxA levels
are interstitial service floors (one large room per wing, few partitions) [plan]. P1 is the roof
with small stair/elevator penthouses [plan].

| Part | Outline (slab frame) | Source |
|---|---|---|
| Lab bar, floors G1-04A | s -51..90, t 0..~29 (C-wing south of s -38 is t 1..25) | [plan] 04 and 01; OSM west face |
| Atrium | s 15..81, t 28.8..44.7, ground level only on the plans (open to the skylight) | [plan] G1; OSM |
| SE annex (GB00B) | s -3..15, t 30..54, rooms on G1 and 01 | [plan] G1, 01 |
| Roof penthouses | north tip s 80.5..86.5, middle core s -8..-1, south core s -48..-42 | [plan] P1 |

## Heights

Heights are above the LiDAR ground datum (= z 0, ground +0.1 m around the building). [lidar] = NRCan
HRDEM 1 m DSM (2020) via `_tools/lidar_heights.py HRIC` (output in gitignored `../refs/view_only/`).

| Item | Value | Mark |
|---|---|---|
| Storeys above ground | G1 + 9 bands (G1A..04A) = 10 equal bands | [seen] hero; [plan] level list |
| G1 | 4.5 m | [inferred] |
| Upper bands | 3.68 m each (bar roof 37.6 m) | [inferred] split of the LiDAR roof; hero shows equal pitch |
| Bar roof | 38.1 m top incl. parapet (2083 m2 at 38.1) | [lidar] (old build said 35.1 m, [inferred], too low) |
| N tip (s > 76) and S end of C-wing (s < -46) | 30.5 m (7 bands, roof 30.26 + 0.45 parapet) | [lidar]; cut lines [inferred] |
| Penthouses | N 36.1 m, middle core 39.9 m (155 m2), S core 33.5 m | [lidar] levels 36.3 / 39.9 / 33.5; footprints [plan] P1 |
| Exhaust stacks | to 41.5 m (lidar max), two groups of 4 | [seen] ref1 (exist); positions and height [inferred] |
| Atrium roof | 17.2 m; N end 22.1 m; two skylight strips to 18.7 m | [lidar] 17.1 / 22.1 / 18.7 (old build: 21.5 m, [inferred]) |
| SE annex | 15.5 m (4 storeys) | [lidar] 15.3 m (old build: 8.0 m, [inferred]) |
| Parapet | 0.45 m (atrium 0.3 m), metal coping | [inferred] |

Old build footprint choices kept: OSM way/487856208 ring for the bar, atrium and annex, with the atrium
and annex cut off the bar at t = 28.8 [plan, floors 01-04]; the annex and atrium outlines from the
OSM ring vertices (10.45, -26.39), (11.23, -46.77), (19.08, -30.49), (38.87, 32.92).

## Faces

- N end (walls 5-6, 21 m wide) and the first ~8 m of the W face: blue glass curtain wall, all storeys, dark spandrel bands [seen hero]. Mullion pitch 1.5 m [inferred].
- W face, next ~12 m: grey metal panel with strip windows [seen hero].
- W face, rest of the north part: green-tinted horizontal-band curtain wall [seen hero, construction photos]; ground colonnade, 1.5 m recess, columns every 9 m [seen hero, spacing inferred].
- C-wing W face: same glass bands, flush ground floor [inferred].
- E face above the atrium, S end, C-wing E face: grey metal panel with strip windows [inferred; ref2 shows grey panels inside the atrium].
- Atrium: clear glass walls on N, E and S [inferred], membrane roof with two skylight strips [seen aerial, lidar].
- SE annex: grey metal panel with strip windows, ground storey included [inferred].
- Roof: ballast gravel [seen aerial], metal parapet cap [inferred].
- Materials (8 in hi): cf_glass_blue/green/clear/spandrel, cf_mullion_silver, cf_metal_silver (grey-tinted), cf_roof_gravel, cf_rooftop_mech. The old build's grey panel tint (0.62, 0.65, 0.70) and glass tints are replaced by the library materials and a lighter K.tint on cf_metal_silver.

## Entrances

No OSM entrance nodes exist for HRIC (`osm_doors.py HRIC` lists none; Overpass blocked, so no node ids). All door positions below are [inferred] except where the photo shows the door.

| Id | Where | Look | Marks |
|---|---|---|---|
| N | N end, wall 5 (from (23.24, 47.52)), u 4.1..5.3, flush at grade | single glass leaf (0.95 m), thin silver frame, flush, no canopy, steps, rail or opener post | [seen hero uc_hero.jpg 2015-03-02, view-only]: single leaf, silver frame, flush, no canopy; u 4.1..5.3 and leaf width [inferred] (oblique, low res) |
| W | W face colonnade, s ~ 50 (u 24.2..27.8 on wall 9), set 1.5 m back | glass pair with side lights and transom in the colonnade storefront | position and look [inferred] (colonnade [seen] hero) |
| E | Atrium E wall, s ~ 40 | glass pair with side lights, transom, flat silver canopy on two columns, opener post | [inferred] (the atrium links to HMRB/HSC; no photo of the door) |

Cameras: `ent_N`, `ent_W`, `ent_E` in `build.py`; `renders/cmp_ent_N_before_after.jpg` = old model | new, same camera.

## Known gaps

- No committable photo of the N, W or S faces at eye level: all massing/facade detail comes from the view-only hero, aerial and LiDAR.
- Cut lines of the low N tip (s 76) and S end (s -46) and the atrium step (s 64) are guesses from the 8 m LiDAR grid.
- Entrance W and E positions are guesses. The hero camera in `VIEWS["vo_hero"]` is hand-placed, not fitted.
