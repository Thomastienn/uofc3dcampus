# CDC reference pack

Child Development Centre, University of Calgary, 3820 24 Avenue NW (completed 2007).
Architect: Kasian Architecture Interior Design and Planning. First LEED Platinum building in
Alberta. Four storeys over a basement parkade (B1), a mechanical penthouse (P1) on the roof.

Marks: **[seen]** = visible in a listed photo (all view-only, see `../refs/SOURCES.md`). **[aerial]** = City of
Calgary aerial, 16-18 Sep 2026. **[plan]** = floor plans in `plans/`. **[lidar]** = NRCan HRDEM 1 m DSM/DTM (2020)
via `lidar_heights.py` (datum 1114.40 m asl, ground +0.0..+0.2 m around the building). **[inferred]** = deduced.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/26809277
(51.0747623, -114.1439867). z = 0 is the ground floor (F01).

## Photos

No committable photo exists. Google Street View (UC Geospatial), capture Jul 2026: sv_E, sv_E2, sv_Edoor, sv_S1..S3,
sv_exitE, E2, E3, sv_W2. Older: gab1..3 (published Jan 2011) and uc_hero (uploaded Mar 2020), used only for parts that
the 2026 photos show unchanged (every panel visible in both is the same) or do not reach: the top of the E end with the
handprint, the right part of the W block's E face behind the trees, the ground storey of the W block's S face.

Sizes come from the photos rectified to the wall planes, with each camera solved against the footprint corners
(`VIEWS` in `build.py`).

## Plan placement (warning)

`extract_plans.py` IoU vs OSM: 01 0.98, 02 0.83, 03-04 0.88, B1 0.96, P1 0.23. P1 is shifted (+7.6, +0.3), not used:
the penthouse comes from LiDAR and the aerial. `build.py` uses rings snapped to OSM; `outlines.json` keeps the raw values.

## Massing

| Part | Ring / height | Source |
|---|---|---|
| Ground storey | full OSM footprint | [plan] |
| W block | x -44.7..29.6, y -2.4..20.9, top 18.1 | [plan 02-04][lidar] |
| SE block | x -4.8..53.7, y -20.3..-1.8, top 18.1 | [plan 02-04][lidar] |
| Window rows | sills 6.05 / 10.25 / 14.45, storey 4.2 m | [seen sv_exitE3, sv_W2, sv_Edoor] |
| S strip | x -4.8..38, y -25.2..-20.3, brick top 5.3, tan gravel roof | [plan 01][seen sv_Edoor][aerial] |
| NW wing | x -53.7..-38.5, y 6.6..22.9, top 4.9 | [plan 01][lidar 4.7] |
| Penthouse | x 3.8..22, y -12..16.4, +6.0; lower part to x 38.5, +4.6; pale panels | [lidar][aerial][seen gab1] |
| Louvred monitor, stair box | +2.2, +2.4 | [lidar][aerial] |
| Dark plant, two hatches, paver walk | on the roof | place [aerial], height [inferred] |

The dark roof patches of the 2026-12-10 model are gone: the Sep 2026 aerial shows plain white roof there.

## Faces (changed 2026-12-21)

| Face | Model | Status |
|---|---|---|
| S faces, both blocks | horizontal lap zinc #5B696A in 0.3 m courses; separate white-framed windows in 2.75 m bays (fixed, fixed + sash, double); vertical seams | [seen sv_Edoor, sv_S3, sv_W2, Jul 2026]; SE block west of x 21: bay order [inferred] |
| W block S face, east half | ribbon with wide white mullions, x -28..-6 | [seen sv_W2; ends from gab3] |
| W block S face, ground | zinc to the ground, tall narrow windows and glazed playground doors | x > -24 [seen gab3]; west of it one window seen (sv_W2), rest [inferred] |
| PV | tilted blue panels ~45 deg on brackets with hangers, 3 rows on the SE block, 4 on the W block | [seen sv_Edoor, sv_E2, sv_W2] |
| E end of the SE block | 18 x 13 panels read one by one, handprint traced, triple window, glass strip 5 panels high, 4 wide windows on a brick base | [seen gab1; same in sv_E2, Jul 2026] |
| E face of the W block | 22 x 13 panels, 4 window rows, dark base, exit door | [seen sv_exitE3, Jul 2026]; right third from gab1; top left corner (3 rows x 4 columns) [inferred] |
| W face of the SE block | 18 x 13 panels | [seen sv_W2, Jul 2026]; panels behind the playground roofs [inferred] |
| W end of the W block | 23 x 13 panels | [seen sv_W2, Jul 2026]; north half blurred, some shades [inferred] |
| N face of the SE block (courtyard) | blank zinc, one glass bay x 41.7..45.5 to 9.9 m, cafe door, flush grey door, small windows at the inner corner | [seen sv_exitE2, Jul 2026]; top of the bay [inferred] |
| N face of the W block | zinc with the window pattern of the south faces, no PV | [inferred]: no Street View there |
| Ground, SE block east of the lobby | brick base 0.7, teal glass to 3.3 in white frames, white piers | [seen sv_Edoor, sv_E, sv_E2]; repeat of the pane pattern [inferred] |
| S strip | brown brick, tall narrow windows, one glazed side door x 17.7..19.1 | x > 17 [seen sv_S3]; west of it [inferred] |
| NW wing | brown brick; S side 3 tall windows, door with side window | S side [seen sv_W2]; other sides [inferred] |
| Parkade level under the wing | brick, one dark opening | [lidar] ground falls 2-3.3 m; look [inferred] |

The 2026-12-10 model had the courtyard faces swapped (zinc and bays on the W block): sv_exitE looks due west, so the
checker wall is the W block and the zinc wall with the bay is the SE block.

## Entrances (all via `ak.entrance`; OSM nodes by position)

| Door | OSM position | Model | Status |
|---|---|---|---|
| main S | (33.3, -25.2), wheelchair=yes | x 31.2..33.1: 2 white-framed leaves, sidelight, transom row; corner glazing on a brick base to x 34.9 | [seen sv_S2, sv_S3, sv_Edoor]; opener post [inferred] |
| main E | (38.0, -22.7), wheelchair=yes | open passage under the brick, pier at the corner; 2 leaves in the glazed lobby wall inside it | passage [seen sv_E2, sv_S2]; leaves [inferred] |
| exit | (29.6, 13.6) | single dark door in the checker, y 12.4..13.4, lamp | [seen sv_exitE3] |
| exit | (29.6, 1.1) | none on that spot; cafe door x 42 and flush grey door x 36.4 on the N face of the SE block | [seen sv_exitE2, sv_exitE3] |

Sign wall x 38.4..48.9, y -25.1, 3.1 m high: five rows of frosted green panes on posts, a few open; glass roof from it
back to the building [seen sv_Edoor, sv_E2][aerial]. The lettering is not modelled. The glass panes of the terrace rail
are left out (rail and posts only): glass is opaque in this kit.

Before and now, main entrance: `renders/cmp_ent_S_before_after.jpg`.

## Materials

Zinc = `cf_concrete_board` tinted (the only library tile with horizontal courses) plus real laps in hi. Panels, frames,
penthouse and frosted glass = `cf_trim_white` tinted. PV = `cf_glass_blue`. Gravel = `cf_precast_cream` tinted.
