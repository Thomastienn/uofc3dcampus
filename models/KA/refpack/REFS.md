# KA: Kananaskis Hall, reference pack

No floor plan exists in `data/`. Footprint: OSM way/25619423 (`refpack/osm.json`, ODbL), tags
`building:levels=7`, `height=25`. `refpack/plans/outlines.json` is written by hand from it (extract_plans.py
finds no `data/osm.json` entry for KA): vertex-mean origin, `x = (lon - lon0) * 111320 * cos(lat0)`,
`y = (lat - lat0) * 110540`; ring order kept (already CCW), so the vertex ids below are the old ones.

## Sources and dates

- ref1_grizzwald.jpg (Wikimedia Commons, Grizzwald, public domain, 2006 photo) and ref2_qyd_aerial.jpg
  (Qyd, CC BY 2.5): committed, see `refs/SOURCES.md`.
- NRCan HRDEM 1 m DSM/DTM (2020), `lidar_heights.py KA`: view-only output in `refs/view_only/`.
- View only, not committed (absent from a fresh worktree; none were saved for this remodel):
  vo_ucal_ka_exterior.jpg (ucalgary.ca residence page, (c) UCalgary), vo_ucal_first_year_tours.jpg,
  vo_esri_sat.jpg (Esri World Imagery). Facts taken from them in the old build are kept below, tagged as before.
- OSM entrance nodes: `osm_doors.py KA` (Overpass is blocked from this IP, so no node ids; positions only).

## Frame and heights

- Origin: vertex mean of the OSM ring. z = 0 = grade at the east (main) entrance, about HRDEM datum + 0.3 [lidar].
  The old build put z = 0 at the viewer terrain at the origin (no base in `data/terrain.json`, viewer
  `stage.ts baseY`); viewer ground along the ring ran -0.51 to +0.07 m. Walls start at -0.4 (under the render ground).
- [lidar] HRDEM datum 1107.80 m asl (10th percentile of the ground outside the walls); ground +0.0 to +0.3 by side.
  Roof levels above datum: wings 21.3 m (641 m2), hex centre 24.9 (74 m2), penthouse 26.9 (39 m2), top 29.8
  (p99 29.2). Shifted by -0.3: wings 20.9-21.0 (built ROOF 20.9 + 0.3 parapet), centre 24.6, penthouse 26.6,
  plant 29.0 and 28.4. Old build (viewer-ground z 0): wings 21, centre 25, penthouse 26.8, plant ~29 (28.6 top) [DSM].
  OSM `height=25` matches the centre, not the wings.

## Massing and facades

| Part | Status |
|---|---|
| Y plan: three wings and a hexagonal centre; wing rings are chords of the OSM ring (vertex ids in `build.py`) | [seen] aerial, OSM, [lidar] |
| Half-sunk basement 1.65 m with low windows, 7 window rows of 2.75 m storeys | [seen] ref1 (7 rows), OSM levels=7 |
| Pier-and-spandrel frame, one wide window (centre mullion) per bay, bay = OSM face length / 3.75 m | frame [seen] ref1, vo_ucal_ka_exterior; bay count [inferred] |
| Precast colour: grey-buff (K_WALL 0.86,0.83,0.77) | [seen] sv Jul/Aug 2026 (duller than ref1 of 2006) |
| Wing west end (edge 2-3): blank wall, no windows, no panel strip | [seen] sv Aug 2026 faceW |
| Long faces: ribbon windows under horizontal bands, piers, shorter ground-floor windows (basement slot), north face has no doors | [seen] sv Aug 2026 faceN, entE; bay count [inferred] |
| Panel strip on other ends | no sv shot shows it (trees, angle); kept from vo_ucal_ka_exterior [inferred] |
| Red / dark / teal panel strip on one junction face and one wing end | [seen] vo_ucal_ka_exterior, vo_ucal_first_year_tours |
| Same strip on the other junction faces and wing ends; panel colour order | [inferred] |
| Hex centre above the wing roofs, louvre slots near its top | [seen] ref1 (lattice screen, 2006), vo_ucal_ka_exterior (louvres; modelled) |
| Penthouse (0.68 x hex) and roof plant (two boxes) | [lidar], Esri aerial [sat]; boxes simplified |
| Faces not in any photo | [inferred] copies of the seen faces (north, west long faces now [seen] sv, match) |

## Entrances (osm_doors.py KA, model frame)

| Door | OSM position | Where | Look |
|---|---|---|---|
| Main | (10.8, -1.3) entrance=yes, vertex 25 | east junction (core edge 24-26), opening 3.2 m | dark-framed glazed double door (left of centre) in a 0.4 m recess between piers, wider dark panel right of it, flat soffit, no projecting canopy [seen sv Jul 2026 entE_door, tree partly in the way]; 3 shallow steps up from the path (landing 0.6, 0.33 run, 0.45 total) and brick planter wall with stone cap right of the steps [seen sv Jul 2026]; position [seen ref1, sv]; leaf width 0.95, recess depth, step dimensions, dark transom [inferred] |
| Second | (-3.9, -6.8) entrance=yes, vertex 10 | SW junction (core edge 7-13), u 6.6 | pair of glass doors, small canopy; door hidden by a dumpster and truck in sv Aug 2026 (entSW_zoom), whole look [inferred] |
| Exit | (15.1, -26.6) entrance=exit, vertex 23 | south wing, east end face | solid single door, small canopy; not visible in sv Aug 2026 (exitE, exitE2), [inferred] |
| not modelled | (-43.0, 26.3) access=private entrance=yes | 18 m off the footprint | |

Steps at the main door: 3 risers [seen sv Jul 2026]; ground is within 0.3 m of the floor [lidar], so they sit below the render ground (z -0.02) and show only in the viewer.

## Camera

`ref1_grizzwald`: least-squares fit (old frame) on 6 points (wing roof corners, junction corners, door foot,
right wing foot), eye 1.6 m, rms 6.9 px at 768 x 576. Photo junction taken to be the east one. The cmp shows
the same offset as the old build (wings read longer than in the photo): the fit is rough. Wing roof heights
from the DSM agree with the photo within that error. Eye-level cameras `ent_east`, `ent_sw`, `ent_exit` are
generated from the junction chords; `renders/ent_east_before_after.jpg` is old model | new model, same camera.

## Known simplifications

2006 lattice screen, roof pipes, canopy post detail, the small wall steps at wing ends, steps and ramps at the
doors are not modelled. Chord walls ignore the 0.5-2 m kinks of the OSM ring. RU and IH reuse
`legacy_hall.py` (the old modelkit hall()/frame()/run(), unchanged) via `build.py`.

## Street View (view-only, refs/view_only, not committed)

Main entrance: `VIEWS` `sv_entE`, `sv_entE_door` in build.py (pano @51.0753404,-114.1344479, Jul 2026, h270/245);
render in `renders/view_only/`. Still [inferred] (no photo shows it): SW door look, exit door look, the private
door (-43.0, 26.3), leaf width/recess depth/transom of the main door, red/teal strip on ends other than the
vo_ucal one.
