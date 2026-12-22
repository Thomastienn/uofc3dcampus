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

## Remodel of 2026-12-21: what changed and why

Photos: Street View Jul-Aug 2026 (sv_*), City of Calgary aerial of 16-18 Sep 2026 (0.094 m/px, local copy, not
committed), ref1 (about 2006) only where no newer photo shows the part. RU is the twin hall; its Street View shots of
Jun-Aug 2026 fill gaps where said.

| Part | Now | Evidence |
|---|---|---|
| East junction | three equal window columns over the main door, no coloured strip | [seen] ref1; same in RU sv_W, Jun 2026 |
| North junction | three window columns, no strip | [seen] sv_faceN, Aug 2026 |
| SW junction | window, panel strip, window; strip runs from the door to the top windows | [seen] sv_entSW_d Aug 2026, aerial |
| Wing ends and jog walls | blank aggregate panels with joints, no strip, no windows | [seen] sv_faceW Aug 2026 (west); others [inferred], as on RU |
| Strip in the notch beside a long face | 1.8 m wide, wall set back about 1 m | south wing [seen] sv_exitE, sv_exitE2 Aug 2026; west and north-east wings [inferred] |
| Strip colours | red (190,40,45), grey-blue panes (64,87,100), dark glass; row order from the south wing | [seen] sv_exitE; the lowest rows and the other strips [inferred] |
| Long faces | 6 bays, spandrels bow out 0.1 m, window fills the bay, bronze frame, wide pane between narrow vents | [seen] sv_faceN, sv_exitE2 Aug 2026; all six faces alike [inferred] |
| Core, east and north-east | open well behind posts, top beam and pierced screens | well and frame [seen] aerial; screen pattern [seen] ref1, about 2006, no newer photo shows it |
| Core, SW | three groups of louvre slots | [seen] sv_entSW_d Aug 2026; north side [inferred] |
| Core roof | raised part, white unit in the well, three antenna groups | plan [seen] aerial, heights [lidar]; well floor z 22.0 +-0.5 [inferred] |
| Wing roofs | gravel, two rows of pale pavers, pale coping with a thin dark flashing | [seen] aerial, sv_entSW_d |
| Colour | pale grey-cream walls, neutral dark glass | [seen] sv_exitE |
| Massing | half-sunk basement 1.65 m, 7 storeys of 2.75 m, Y plan from the OSM ring | [seen] ref1, OSM, [lidar]; unchanged |

## Entrances (osm_doors.py KA, model frame)

| Door | OSM position | Where | Look |
|---|---|---|---|
| Main | (10.8, -1.3) entrance=yes, vertex 25 | middle bay of the east junction | dark brown double door with glazed upper part, stone infill with a low window on each side, thin slab canopy, 3 steps, stone planter walls [seen sv_entE_door Jul 2026, sv_exitE_zoom Aug 2026, a tree in the way; canopy width and side bays from RU sv_W Jun 2026] |
| Second | (-3.9, -6.8) entrance=yes, vertex 10 | foot of the SW strip, 1.7 m west of the node | pair of dark glazed doors, no canopy: strip and dark foot [seen sv_entSW_d Aug 2026], doors [inferred] from RU sv_NE |
| Exit | (15.1, -26.6) entrance=exit, vertex 23 | foot of the south wing strip, 2.6 m south of the node | single dark glazed door [inferred]: on RU the OSM exit node lies on that wall |
| not modelled | (-43.0, 26.3) access=private entrance=yes | 18 m off the footprint | |

Door floor z 0.45, three risers from the path at z 0 [seen sv_entE_door; lidar ground]. Leaf width and recess depth [inferred].

## Camera

`ref1_grizzwald`: least-squares fit (old frame) on 6 points (wing roof corners, junction corners, door foot,
right wing foot), eye 1.6 m, rms 6.9 px at 768 x 576. Photo junction taken to be the east one. The cmp shows
the same offset as the old build (wings read longer than in the photo): the fit is rough. Wing roof heights
from the DSM agree with the photo within that error. Eye-level cameras `ent_east`, `ent_sw`, `ent_exit` are
generated from the junction chords; `renders/ent_east_before_after.jpg` is old model | new model of 2026-12-21, same camera.

## Ground check

`check:ground` reports a sink of 0.59 m (limit 0.5) at the north junction, the same as before this remodel. The viewer's 16 m
terrain is about 0.3 m higher there than the 1 m LiDAR ground (z -0.1). Raising the wall foot would open a visible gap at the
west end, where the terrain is lower, so the foot stays at z -0.4.

## Known simplifications

Small roof pipes and hatches, the notices and bins at the doors are not modelled. The screen is a coarse checker of the
real pierced blocks. No photo from 2020 or later shows the north-east wing end or the upper part of the east junction.

## Street View (view-only, refs/view_only, not committed)

`VIEWS` in build.py holds the matching cameras: sv_entE, sv_entE_door, sv_exitE, sv_exitE2, sv_faceN, sv_faceW, sv_entSW_d,
and vo_top for the aerial. Renders go to `renders/view_only/`.
