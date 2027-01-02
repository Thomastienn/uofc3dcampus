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

Facades redone 2026-12-21 from Street View (UC Geospatial, May-Jul 2026) and Apple Look Around (Aug 2025). The free 2013
photos (Daderot 141, 147, 150) agree with them on every face they show, so they still serve for close detail.
`sv_eeel_*` and `es_eeel*` are view-only files in `.claude/model-audit/refs/bld_a/`, `eeel_*_la_*` in `local/refs/outdoor-east/`.

### South (long face, main promenade)
- Per storey: dark window strip (floor +1.4 to +4.0) behind three silver shelves 0.9 m deep (+2.4, +3.2, +4.0), then a pale
  shingle screen, three courses, over the floor edge [seen sv_Stower 2026-07, eeel_arches_la_W 2025]. Ground storey: one course
  of shingles, dark glass, four shelves (z 2.1, 2.95, 4.05, 4.76).
- The shelves are straight. They look wavy in Street View only: the bends grow with height and vanish at eye level, canopies in the same
  panoramas bend too, and Look Around 2025 and the 2013 photos show straight lines.
- Lime louvre block x 16.3..32.2, two panels (z 11.0-14.2, 14.4-17.7), 0.95 m out, about one fold per metre [seen sv_Stower,
  which gives x; z from the ref_150 fit]. One panel over the pavilion x -27.6..-11.6, z 5.9-9.4 [seen sv_eeel_s 2026-07].
- Glazed stair columns x -36.4..-33.4 and 33.7..36.7 (stairs on plan 01): glass one course lower per storey [seen sv_Stower, 141].
- One-storey glazed entrance pavilion x -32.5..-11.3, 4.2 m out [plan 01, seen 141].

### East (short face)
- Silver shingles edge to edge, tiles about 1.4 x 0.84 m, from a 0.5 m concrete base to the roof [seen sv_E 2026-05,
  sv_Eside 2026-07, 147]. Window patch 9.5-28.6 m from the south corner, one row per storey (floor +0.8 to +4.2); silver blades
  at 45 degrees over 12.4-26.0 m, 1.55 m apart, rising to the north [seen sv_E].
- Ground storey north of the door: plain grey panels, two high windows, loading door under a second flat canopy [seen sv_E;
  canopy depth 3 m inferred].
- Entrance canopy 4.6 m deep, 3.6-13.8 m from the south corner [plan 01, seen sv_E].
- NE cooling yard 14 x 13.5 m (B1 plan polygon): open to the sky and, on its south side, to the drive; concrete walls 4 m high [inferred], coolers and pipes on a pad [City of Calgary aerial, Sep 2026 (0.09 m)]. Taken for a closed block before.

### West (short face)
- Same shingles [seen sv_W2 2026-07, sv_Wcanopy 2026-07]. Window patch 9.9-28.9 m from the north corner with a dark window stack
  at each end [sat es_eeel, date unknown]; the blades between the stacks and their direction are carried over from the
  east end [inferred]. No head-on photo of the upper storeys from 2020 or later.
- Entrance canopy y -15.3..3.7 [plan 01, es_eeel], 4.6 m deep. The old 33 m canopy was wrong.
- Ground storey: shingles on a 0.9 m concrete base north of the canopy [seen sv_Wcanopy], glass under it [seen sv_W]; south of
  it as north of it [inferred].

### North (long face)
- Per storey a ribbon of panes 2.7 m high (floor +1.0 to +3.7, 1.6 m pitch, one transom) and a band of three shingle courses
  [seen sv_eeel_e 2026-07, eeel_north_berm_la_S and eeel_north_brick_la_SW 2025]. Glazed stair columns as on the south.
- Lime louvre block x 15.8..33.6, two panels (z 16.0-19.35, 19.55-22.9) [seen and measured on sv_eeel_e, fit 3.8 px].
- Ground storey: glass from the brick block to the east stair; east of it shingles with one low window x 37.9..48.4,
  z 1.2-2.9 [seen sv_eeel_e].
- Two-storey charcoal-brick block x -33..-10.5 to y 20.5, top 7 m, with a tall glass slot
  (2.2 m wide, z 0.9-6.2) about 0.6 m from its west end; long thin charcoal-grey courses with dark horizontal joints
  about 1.6 m apart [seen eeel_north_brick_la_SW, eeel_north_canopy_la_S 2025]; grass bank (~1 m) from its base to the
  sidewalk, low mound in front of the glass east of it [seen: Apple Look Around 2025 at
  https://maps.apple.com/?ll=51.08140,-114.13000&z=19 heading S, view only; top height LiDAR].
- The canopy walk with steps and stone plinth west of the block is its own model, `models/STR_EEEL_ARCHES` (x -58.8..-33 here).
- The old exit stair box (x 33.9..36.8 to y 24.2) is gone: sv_eeel_e shows only the berm and the three intake towers
  (`models/STR_TANKS_EEEL`) there. A small exit door at the foot of the stair column is [seen], not modelled.

## Roof
- White membrane, thin dark fascia, 0.7 m overhang [seen, sat].
- Atrium monitor (centre, glazed sides, 5.5 m) [plan P1 + section, lidar 32 m].
- East penthouse 6.3 m, west stair and lift house 6.3 m, low boxes 2.6-3.3 m beside them [sat es_eeel; heights lidar 2020]. The old
  18 x 18 m west penthouse was the outline of a roof terrace: lidar reads plain roof there. The lidar raster sits about 3 m
  north of the plan frame. Glazed or solid sides of the monitor are not visible from the ground [inferred].
- Exhaust duct along the north half of the roof, both ends turn south [sat, lidar].

## Cameras
- `ref_150`: 6 points (3 roof-overhang corners, 3 base corners; far bases partly hidden), rms 8.7 px.
- `ref_147`: 6 points (2 roof corners, 2 bases, canopy ends), rms 15.2 px (far SW corner uncertain).
- `sv_N` (view-only sv_eeel_e.png): 11 points on the north face, rms 3.8 px. `sv_Stower`, `sv_W2`: placed by hand.
- `la_brick` (view-only eeel_north_brick_la_SW.jpg): placed by eye.
- `daderot_141` has no visible building corner, so no camera.

## Archkit remodel (this build)

Materials (8): cf_glass_clear (tinted per face: north ribbons pale, ends and south darker), cf_mullion_silver,
cf_trim_white tinted silver (shingles, shelves, blades, fascia, penthouses, duct; lime louvres), cf_concrete_board (north block,
tinted charcoal: brown brick cannot be tinted grey, and the boards give the long thin courses), cf_concrete_grey, cf_roof_white, cf_cedar (soffits), cf_roof_green (grass bank).
lo merges to glass / silver / concrete; its west canopy is one slab.
cf_metal_silver is not used: its panel texture draws joints that the shingles do not have.
Shingles: `lo` flat, `md` whole courses with bright seams, `hi` single tiles in slightly different shades.
The tower footprint stays the plan rectangle (X0..X1, Y0..Y1); the OSM ring is only the roof-slab outline (+0.7 m overhang).

## Entrances

No OSM entrance nodes for EEEL (`osm_doors.py EEEL` prints none). Cameras `ent_south|east|west` in build.py; Street View
views `sv_W`, `sv_Wcanopy`, `sv_E`, `sv_Eside`, `sv_Stower` (view-only, `MK_CAMS=...`, refs in `refs/view_only/SHOTS.md`).

- **West (photographed main entrance)** [seen sv 2026-07, sv_W/sv_Wcanopy/sv_W2]: canopy (u 9.9..28.9, 4.6 m out,
  pale fascia, wood-look soffit = cf_cedar), square columns about every 4 m plus one at each side and between the 2 door pairs; 4 leaves
  (2 pairs), mid rail per leaf, tall dark transom to the soffit, light frame; flat paving. Not modelled: stone steps and seating wall at the north end, "750" numeral,
  recessed downlights [seen, skipped]. Opener post [seen: grey stub right of the doors].
- **East** [seen sv_E, sv_Eside 2026-05/07]: pale-grey canopy 4.6 m out, no columns, flush paving; one door pair plus sidelight at u 9.9..12.7,
  the vestibule 135Z of plan 01; sv_E, sv_Eside, 147 and 150 agree (it stood 3 m too far south before). Flat piers at u 6.0 and 9.6 [seen 147].
- **South tower door** [seen sv_Stower 2026-07]: small glazed double door at the foot of the east stair, x 34..36.4
  [plan 01 stair 130Y; sv_Stower and 150 agree]. The small step is hidden under the render ground, not modelled.
- **South pavilion (plan main entrance)** [inferred]: hole u 6.6..14.6, 4 leaves, canopy 2.4 m, 2 steps, opener. sv_Spav shows glass doors
  in the east part and daderot_141 2 door pairs [seen, distant]; leaf detail, canopy depth, steps stay [inferred].
- North: doors under the canopy walk, modelled in `STR_EEEL_ARCHES`.

## Known gaps

- Shingle puffs are flat laps, shelf tops are solid (louvred in reality), exit door on the north face missing.
- The shingles are painted silver, not mirror metal: they do not reflect the sky as the real ones do [seen sv_E].
- lo tier: the 10 m east canopy is left out.
- View-only pano positions are approximate (sv_W camera shifted to centre the doors).
