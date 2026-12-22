# ICT reference pack

Information and Communications Technology building (ICT), University of Calgary, completed
about 2002. Design team per UCalgary facilities: Stantec Architecture, HOK, Barry Johns
Architecture, BRZ Partnership. A 7-storey tower with long W and E curtain-wall faces and stepped N and S ends: silver
panel walls with glass boxes round the outer corner of each step, and a glazed stair core. A 2-storey glazed W
wing and a 1-storey E lecture wedge in buff split-face block sit against it. No renovation of the exterior
found up to the Jul 2026 Street View: what the 2013 photos show is the same there.

## Remodel of 2026-12-21

The photo poses were solved from the ring corners (residual a few px). Three were wrong before, so parts of
the building were modelled on the wrong side:

- d155 is the **NE corner** (E face + N end), not the SW one. d139 and d157 are the **SE corner**, not the N end.
- sv_N_door stands at (22.2, 38.9) and looks along the true heading (227 deg).

| Change | Evidence |
|---|---|
| N and S ends: triangular glass bays replaced by the plan's square steps, glass from F02 on the outer corners, silver between, walls to the ground or overhangs as on plan F01 | d138, d139, d155, d157 (2013); sv_SE_a (Jun 2026), sv_N_door (Jul 2026); plans F01, F02 |
| Storey pattern: two pale rows, clear glass, mauve spandrel, dark ledge; long faces repeat every 3 m a pale strip, a narrow light with a red vent, a wide light | d139, d155 (2013); sv_SE_a, sv_W (2026) |
| E face: the 4 m silver strip and the deep louvres at its S end are gone; the pattern runs to the corner trim | d139; sv_SE_a (Jun 2026) |
| N core: E wall rises as a sloped blade over a lower roof | d155; LiDAR 2020 (lower roof) |
| Solar chimneys to 43.2 / 43.3 (were 40.8 / 42.0); S one slender, louvre and glass on the outer end | LiDAR 2020; d138 |
| Stair cores stop 0.9 m above the ground on a silver panel row | sv_N_door (Jul 2026), d157 |
| N entrance: white double door in the glass wall set back under the tower (y 19.6); the two dark leaves are service doors in the recess W of it | sv_N_door (Jul 2026), plan F01 |
| SE corner: glazed single door, round columns, block wall with a louvre band under the overhang | d139 (2013), sv_SE_a (Jun 2026) |
| Wedge S side: four glass slots, a bay of smooth grey-beige panels, stone to the top; stone now pale buff | sv_SE_a, sv_SE20 (Jun 2026) |
| W wing: pale plinth, glass up to a thin dark cap | sv_W (Jul 2026) |
| Glass: reflective grey-green on the tower, blue-grey on the W wing (was one flat teal) | sv_N_door, sv_W (Jul 2026) |
| SE corner: the block wall under the overhang joins the wedge wall (a 0.1 m slit was open) | sv_SE_a (Jun 2026), d139 (2013) |
| Lo tier: the wedge keeps its buff stone; the roofs borrow that material, darkened to the gravel's mean colour | same colours as hi |

Not done on purpose: the two yellow panes over the W doors in sv_W and sv_W_zoom are the mirror image of the yellow
penthouse of ENG. The yellow stands on the mirrored roof line, runs on from cell to cell and ends in the middle of a
light. Geometry agrees: from the pano at (-44.9, -7.4, 1.0), the ENG penthouse (E face x -93, y -7..14, z 18.6-27)
mirrored in the W face (x -22.1) falls near y -7.3..-2.2, z 5.3-7.3:
the row and the bays of the photo, to about 1 m (ENG and ICT ground levels taken as equal).

Marks: **[seen]** visible in a listed photo, **[plan]** UCalgary floor plans (`plans/`),
**[lidar]** NRCan HRDEM 2020, **[sat]** Esri z19 imagery, **[inferred]** deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/1174102420
(51.0801868, -114.13032). z = 0 is the F01 floor = LiDAR datum (1111.11 m asl) + 1.5 m, the
ground level on the N, S and W sides. The E side ground is about 1.5 m lower.

## Sources and dates

| Source | Date | Covers |
|---|---|---|
| d138, d139, d155, d157 (Daderot, CC0) | 2013-09-20 | S end from SSW; SE corner; NE corner; SE corner |
| badger (CC BY 2.0) | winter 2015 | E face over the E wedge |
| Street View W pano (view only) | Jul 2026 | W face, W colonnade entrance, W wing glazing |
| Street View SE pano (view only) | Jun 2026 | S end, E face, S side of the E wedge |
| Street View N pano (view only) | Jul 2026 | N end, N entrance |
| Esri z19 (view only) | recent, undated | roofs |
| NRCan HRDEM LiDAR | 2020 | all heights |

The panos are user photospheres (UC Geospatial). The SE and N URLs carry the true heading (within 2 degrees,
solved from ring corners); the W one is about 21 degrees off (hand-matched).

Coverage: W 2026 SV. E d155, badger, 2026 SV (oblique). S 3 photos + 2026 SV. N d155 + 2026 SV. No photo: W wing N
side, wedge N side, annex N and E sides, NW steps of the tower. Roof: LiDAR and satellite only.

## Massing

| Part | Outline | Heights (z) | Mark |
|---|---|---|---|
| Tower F01-F07 | 37 x 67 m, stepped N and S ends | F01 4.6, F02-F07 4.5 each, roof 31.6, parapet 32.3 | [plan] storeys, [lidar] roof 33.1 above datum; storey split [inferred] |
| Penthouse spine + stair cores (P1) | x -8.2..1.2 full length + N/S cores | 32.3-37.5 | [plan], [lidar] 38.9-39.0 |
| SW shaft (P1) | x -21.6..-15.7, y -23.3..-14.1 | to 36.3 | [plan], [lidar] 37.8 |
| N core block | x 1.0..5.7, y 23.3..30.2 | roof 36.1, E wall sloping 36.4 to 39.4 | [lidar] roof; slope [seen d155] |
| Solar chimneys | 3.8 x 4.2 m at (-12.3, -27.5); 4 x 8.6 m at (-4, 23.9) | to 43.2 / 43.3 | [lidar]; S top [seen d138]; N top [inferred] |
| W wing | OSM | roof 11.4, parapet 12.0 | [lidar] 12.9 |
| E wedge | OSM | -1.6 to 7.0, parapet 7.6 | [lidar] 8.5, E ground 0.0 |
| E annex tip | x 54-63 | -1.6 to 3.5 | [lidar] about 5 |

Storey count: 7 [plan F01-F07]. badger shows 6 window rows above the wedge roof, d155 6 above F01.

## Faces

- **W face** (x -22.1) and **E face** (x 15): storey and 3 m module as in the table above [seen d155, sv_W, sv_SE_a].
  F01 set back 1.2 m (W, y -14.3..5.9) and 1.0 m (E, N of the wedge) with round concrete columns [plan, seen
  d155, sv_W]. The S 8.7 m of the W side is plain curtain wall to the ground [seen d138, sv_W].
- **N and S ends**: silver panel walls; glass boxes on the outer corners from F02, down to the ground on the SW step
  [seen d138]. Which edge is glass, silver or cut away at F01: `RUNS`, `under_north`, `under_south` in `build.py`.
  The NW steps mirror the SW ones [inferred; F01 overhang from the plan].
- **Stair cores**: glazed on every free side, a ledge per floor [seen d138, d155, d157, sv_N_door].
- **W wing**: S diagonal face is a 2-storey glass curtain wall with pairs of close transoms [seen SV
  2026]. Other faces silver panels, no windows [inferred: no photo].
- **E wedge**: buff split-face block to the top; slots and panel bay on the S side [seen SV 2026].
  Glazed N diagonal face [sat: glazed strip; seen in no photo, so the curtain wall is inferred].
- **Roofs**: tan-grey gravel/membrane [sat]. Rooftop units [inferred positions].

## Known gaps

- The wedge's fan-shaped raised theatre roof and curved fascia (badger, sat) are flat here.
- The glazed strip along the wedge's N edge may be a sloped skylight rather than a wall.
- NW steps of the tower, W wing N face, annex N and E faces: no photos.
- S core: badger shows the top of its E wall falling about 1 m to the N; LiDAR reads it flat, and it is flat here (37.5).
- The badger camera is hand-placed and stands about 25 m too far E: use it for the window pattern, not for roof heights.
- Small red sign, wall lamps and the ICT totem at the ends are not modelled.

## Plans

`extract_plans.py ICT`: plan footprint vs OSM IoU 0.98 on every level, so placement is good.
Floors F01-F07, P1 (penthouse) and B1 (S end only, below z 0, not modelled).

## Entrances (ak.entrance)

OSM entrance nodes within 30 m of the footprint (`data/osm_paths.json`; local x, y from the model origin).
Positions are [seen] in OSM. Looks from Street View Jul 2026 (view-only, `refs/view_only/SHOTS.md`) and
Commons. Cameras `ent_<face>`; before/after `renders/cmp_ent_W_after_before.jpg` (after | before, 2026-12-10).
Street View checks (view-only, not committed): `renders/view_only/cmp_sv_W.jpg`, `cmp_sv_N.jpg`
(render | photo, cameras `vo_sv_W`, `vo_sv_N`).

| Door | OSM (x, y) | Model | Mark |
|---|---|---|---|
| W colonnade | -22.0, -8.0 (entrance=yes) | two double-door pairs 0.57 m apart, white frames, glazed upper leaf + solid lower panel, transom band, glazed panel between, flush, no canopy; pair centre about 2.4 m S of the node (columns block a centred pair) | look [seen sv 2026-07 sv_W_door, sv_W_zoom]; position [seen OSM], offset from node [inferred]; leaf widths [inferred] |
| N end | 12.9, 22.1 (double door, wheelchair=yes, level 0) | white double door in the F01 glass wall, 2.5 m behind the tower face (y 19.6), round column at the corner. The two dark single leaves are service doors in the recess W of it (x 5.7) | [seen sv 2026-07 sv_N_door, sv_N_zoom; plan F01]; leaf widths [inferred] |
| SE corner | none | glazed single leaf with sidelight on the E-facing F01 wall (x 4.4), round column beside it | [seen d139, sv 2026-06 sv_SE_a]; place from plan F01, leaf width [inferred] |
| E annex S face | 57.5, -13.0 (entrance=yes) | glazed pair, dark reveal, in the tan stone-block wall | position [seen OSM]; look [inferred]; door not visible in sv_SE (S face shows only a vertical glass slit): unconfirmed |
| E annex N face | 57.4, -6.9 (entrance=yes) | same | position [seen OSM]; look [inferred]; no photo |

Annex wall is tan split-face stone block [seen sv_SE_a, sv_SE20], not dark.

Skipped: entrance=emergency nodes (-40.8, 10.8), (-42.8, 11.3), (-55.9, 22.1) on the W wing (not public).
