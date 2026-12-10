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

No OSM entrance nodes are stored for EEEL (`osm_doors.py EEEL` prints none; Overpass refused the query), so no node ids.
Eye-level refs were not available (view-only ArchDaily/CSLA/Look Around photos were absent from this worktree), so looks come
from the old notes plus Daderot 147/150. Cameras `ent_south|east|west` in build.py.

- **South pavilion (main)**: x -32.5..-11.3, y -29.1; hole u 6.6..14.6 on the pavilion south face [plan 01 + seen 141: glazed
  pavilion]; 4 leaves of 1.1 m, head 2.6, transom glass to 4.1, recess 0.4, white canopy 2.4 m out with fascia and 2 columns,
  2 steps, opener post [inferred: door position, leaves, canopy, steps, opener]. Pavilion 5.0 m high, white roof edge.
- **East**: canopy 4.6 m deep, z 4.4-5.2, y -23.5..-9.0 [seen 147/150 + plan]; doors u 5.6..10.6 (y -19.3..-14.3) [inferred
  position under the canopy; 4 leaves, opener post inferred].
- **West**: canopy 3.6 m deep, y -15.2..3.7 [plan 01 + view-only ArchDaily photo, not re-seen]; doors u 16.7..22.1
  (y -3.1..-8.5) [inferred: centred; 4 leaves 1.2 m, opener inferred].
- Not modelled: diagonal fin screens on E (north half, storeys 2-5) and W (middle) ends [seen]; no kit helper for angled fins
  on a curtain wall. No north entrance known.

## Known gaps

- Facade glass reads darker than the pale photos (`renders/cmp_ref_150.jpg`); 6 louvre slats per storey stand in for ~2 real shelves.
