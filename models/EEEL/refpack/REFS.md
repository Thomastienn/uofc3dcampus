# EEEL - Energy Environment Experiential Learning: reference pack

DIALOG + Perkins&Will, completed 2011. Five storeys above grade, one basement (B1), rooftop
penthouses (P1). Long east-west slab, about 113 x 38.5 m at the curtain-wall line.
Tags: [seen] in a photo, [plan] from the UCalgary plans or architect drawings, [inferred] not seen.

## Frame and placement

- Model frame: origin at the vertex-mean centroid of OSM way/4970219, +X east, +Y north.
- Placement: the plan sheets sit about 1.2 m west and 0.7 m south of OSM (outline/OSM IoU
  0.84-0.89). build.py shifts all plan coordinates by **+1.20 m east, +0.67 m north**, which
  centres the floor 02-05 rectangle in the OSM rectangle.
- Plan 01 has ~423 m2 outside OSM: the one-storey north wing beyond OSM's x -34..-12 bump
  (~170), the south entrance pavilion (~87), the west and east entrance canopies (~82, ~33), the
  north exit stair (~27) and two ~9 m2 pads east of the NE corner. OSM otherwise traces the tower roof only.
- OSM outline is ~0.7 m outside the walls on every side: it traces the roof overhang [seen, sat].

## Heights

- 5 storeys above grade [seen: count on the south and east faces].
- Section 2 (view-only) gives ground storey = 1.2 x upper storey [plan]. Its absolute scale
  (from the 38.5 m depth) gives ~6.6 + 4 x 5.5 m, while the photo camera fits want ~24 m to the
  roof. Used the compromise G = 5.8 m, upper 5.0 m: roof slab 25.8 m, fascia top 26.5 m,
  atrium monitor top 32.0 m = OSM `height=32` [plan + inferred].
- Ground at the SE corner may be lower than floor 01 (camera fits drift below grade) [inferred, not modelled].

## Faces

### South (long face, main promenade)
- Pale curtain wall, darker ground storey [seen 141, 147, 150].
- Horizontal sunshade blades: one louvre band per storey, 0.9 m out [seen]; real facade has ~2
  thinner shelves per storey.
- One-storey glazed entrance pavilion x -32.5..-11.3, 4.2 m out [plan 01, seen 141].
- Lime-green panels: storey 2 above the pavilion; storeys 3-4 at x 17..31 [seen 147, 150].

### East (short face)
- Square-grid curtain wall [seen 147, 150]. Diagonal glass-fin screen on the north half,
  storeys 2-5 [seen] - **not modelled** (no tile; see build.py).
- Entrance canopy 4.6 m deep, z 4.4-5.2, y -23.5..-9.0 (widened from the plan to match the photos) [seen + plan].
- NE service block 14 x 13.5 m, 4 m high (B1 plan polygon, roof seen on sat) [plan + sat; height inferred].

### West (short face)
- Square-grid curtain wall, fin screen in the middle [seen, view-only ArchDaily 45/76].
- Entrance canopy y -15.2..3.7, 3.6 m deep [plan 01 + view-only photo].

### North (long face)
- [inferred] plain pale curtain wall, no sunshades. No photo found.
- Two-storey charcoal-brick block x -33..-10.5 to y 20.5, top 7 m, with a tall glass slot
  (2.2 m wide, z 0.9-6.2) about 0.6 m from its west end; grass bank (~1 m) from its base to the
  sidewalk, low mound in front of the glass east of it [seen: Apple Look Around 2025 at
  https://maps.apple.com/?ll=51.08140,-114.13000&z=19 heading S, view only; top height LiDAR].
  West of it the canopy walk is in `models/STR_EEEL_ARCHES`. Replaces the earlier guessed slate-ledge berm.
- Exit stair box x 33.9..36.8 to y 24.2, 3 m [plan 01/B1; height inferred].

## Roof
- White membrane, thin dark fascia, 0.7 m overhang [seen, sat].
- P1 polygons [plan]: atrium clerestory monitor (centre, glazed, 5.5 m) [plan + section];
  west and east mechanical penthouses, 4.0 m [height inferred], light metal panels [inferred].
- Exhaust duct along the north half of the roof, x -48..48 [sat], end bends omitted.

## Cameras
- `ref_150`: 6 points (3 roof-overhang corners, 3 base corners; far bases partly hidden), rms 8.7 px.
- `ref_147`: 6 points (2 roof corners, 2 bases, canopy ends), rms 15.2 px (far SW corner uncertain).
- `daderot_141` has no visible building corner, so no camera.

## Archkit remodel (this build)

Materials (8): cf_glass_blue, cf_mullion_silver, cf_metal_silver (louvres, fascia, penthouses, duct), cf_brick_brown
(north block, tinted charcoal), cf_concrete_grey, cf_roof_white, cf_trim_white (canopies; lime panels = tinted),
cf_roof_green (grass bank). lo merges to glass_blue / concrete_grey / roof_white. Ground-storey glass tinted darker [seen].
All source data above (plan shift, G/S heights, P1 boxes, duct, bank profile, cameras) is carried over unchanged from the old
modelkit build (history keeps it). Louvre slats are `hi`; curtain mullions (1.5 m pitch) and entrance frames are `md`.
The tower footprint stays the plan rectangle (X0..X1, Y0..Y1); the OSM ring is only the roof-slab outline (+0.7 m overhang).

## Entrances

No OSM entrance nodes for EEEL (`osm_doors.py EEEL` prints none). Cameras `ent_south|east|west` in build.py; Street View
views `sv_W`, `sv_Wcanopy`, `sv_E`, `sv_Eside`, `sv_Stower` (view-only, `MK_CAMS=...`, refs in `refs/view_only/SHOTS.md`).

- **West (photographed main entrance)** [seen sv 2026-07, sv_W/sv_Wcanopy/sv_W2]: long colonnade canopy (u 3..36, 4.0 m out,
  pale fascia, wood-look soffit = cf_cedar), square columns about every 4 m plus one at each side and between the 2 door pairs; 4 leaves
  (2 pairs), mid rail per leaf, tall dark transom to the soffit, light frame; flat paving. Glass-block corner wall at the north end
  [seen sv_Wcanopy, modelled as a light glass box]. Not modelled: stone steps and seating wall at the north end, "750" numeral,
  recessed downlights [seen, skipped]. Opener post [seen: grey stub right of the doors].
- **East** [seen sv_E, sv_Eside 2026-05/07]: pale-grey canopy 4.6 m out, no columns, flush paving; one door pair plus sidelight, solid
  silver panel bay to the south of it. Leaf count of the pair is seen as 2; bay panel joints approximate.
- **South tower door** [seen sv_Stower 2026-07]: small glazed double door at grade right of centre; x ~40 m is estimated from pixels
  [inferred +-4 m]. The small step is hidden under the render ground, not modelled.
- **South pavilion (plan main entrance)** [inferred]: hole u 6.6..14.6, 4 leaves, canopy 2.4 m, 2 steps, opener. sv_Spav shows glass doors
  in the east part and daderot_141 2 door pairs [seen, distant]; leaf detail, canopy depth, steps stay [inferred].
- No north entrance known.

## Facade colours [seen]

Upper storeys (E, W, S): silver shingle metal bands (cf_metal_silver) alternating with dark glass strips (sv_E, sv_Stower, sv_W2);
ground storey dark glass; canopy fascia pale grey; lime louvres on the south [seen sv_Stower]; roof edge dark. North face
plain curtain wall [inferred, no photo]. Diagonal fin screens still not modelled [seen]. Mullion pitch on the upper strips is 4.5 m
(md triangle budget), real rhythm is finer [inferred].

## Known gaps

- 6 louvre slats per storey stand in for ~2 real shelves; view-only pano positions are approximate (sv_W camera shifted to centre the doors).
