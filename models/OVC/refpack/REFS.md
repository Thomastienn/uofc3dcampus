# OVC reference pack

Olympic Volunteer Centre (OVC), University of Calgary, 1833 Crowchild Trail NW. Built for the
1988 Winter Olympics at the north end of McMahon Stadium. Two storeys: offices on F01, a tall
hall/lounge on F02 (Red & White Club, renovated as "Stamps House") looking onto the field.

Marks: **[seen]** = visible in a listed photo or screenshot. **[plan]** = read from `plans/`.
**[lidar]** = NRCan HRDEM 1 m (2020), `refs/view_only/lidar_heights.txt`. **[inferred]** = not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4987383
(51.0712608, -114.1221265). z = 0 is F01 = parking and field grade (LiDAR datum 1095.0 m asl).
`build.py` works in a local frame (u along the SE face from the S corner, o out toward the field).

## Sources (newest first)

| File | Date | View | Shows |
|---|---|---|---|
| ../refs/view_only/sv_nw.png | Jun 2024 | Street View, NW parking lot | NW face, centre bay |
| ../refs/view_only/sv_w.png | Jun 2024 | Street View, W | W corner, SW face, berm |
| ../refs/view_only/sv_ne.png | Jun 2023 | Street View, NE road | NE face |
| ../refs/view_only/sv_se_sphere.png | Oct 2022 | photo sphere on the field | SE face, canopy, NE drum |
| ../refs/ref1_roof_soloviev.jpg (CC BY 4.0) | undated (TELUS canopy era) | near-nadir drone | roof, mech box, canopy, decks |
| ../refs/ref2_field_side_soloviev.jpg (CC BY 4.0) | 2024-05-06 | oblique drone view from the SE | field side, patio, round blocks, roof plant |
| ../refs/view_only/vo_uc_aerial.jpg | older ("ROGERS" canopy) | oblique aerial from the S | SE face massing |

Street View: Google car panos render black headless; headed agent-browser worked. No 2025-26
imagery found; nothing suggests exterior changes since 2022-24 (the F02 renovation was interior).

## What changed on 2026-12-21

| Part | Before | Now | Evidence |
|---|---|---|---|
| Field face | tall gridded glass above, low glass row below | tall black glass wall (0.6-6.1 m) with thin red lines, open patio at 7.3 m above it with posts, rail and the box wall behind | ref2 May 2024, sv_se_sphere Oct 2022 |
| End blocks | yellow quarter drums, 5 slits | pale concrete, 5 tall light windows on the curve, green glass rail, straight window wall into the berm, planter and outside stair | ref1 2024, ref2 May 2024, sv_se_sphere Oct 2022, plans F01 and F02 |
| Walls | concrete-like panels with black joints | smooth pale grey siding | sv_nw, sv_w Jun 2024 |
| NW face | flat wall, red mullions | F02 bends in 1.1 m to a bowed centre bay and overhangs the ground floor; near-black ribbon, thin dark mullions, red foot line, rubble plinth, fins | sv_nw, sv_w Jun 2024; plans F01, F02 |
| W corner | red door in a 1 m recess | dark door under the cut-away corner, pillar on the SW side | sv_w Jun 2024 |
| Red stripes | one level | step up with the berm: 4.2, 4.7, 5.25, then an upright and 7.4 m | sv_w Jun 2024, sv_ne Jun 2023 |
| Roof plant | solid white box | open trough: NW screen, sloped SE screen, fan units between, pipe runs | ref1 2024, LiDAR 2020 |

## Massing

`P(u, o)`: u from the S corner along the SE face (54.1 m), o out toward the field.

| Part | Plan | Heights | Mark |
|---|---|---|---|
| Main box | OSM corners N (8.5, 44.7), W (-39.9, 21.8), S (-25.9, -8.9), E (23.0, 14.4) | F02 soffit 2.5, roof 7.8 (NW) to 10.25 (SE), red coping top 8.4 to 10.6 | [OSM, lidar, seen] |
| NW ground floor | o -31.75, straight, fins to the F02 line | 0-2.5 | [plan F01, seen] |
| Roof plant | u 12.0-42.2, o -30.3 to -22.6 | NW screen 10.1, SE screen 11.3 sloping down to the roof | [seen ref1, lidar] |
| Field glass wall | o 6.1 at both ends, 4.9 between u 12.7 and 42.3 | 0.6-6.1, red lines at 0.6, 2.15, 3.7 | [plan F01; line heights read from ref2, +-0.4 m] |
| Patio slab | front at o 9.0 | 6.1-7.3, rail to 8.4 | [lidar, seen] |
| Canopy | u 5.1-49.2, o 0-7.9 | crest 12.3, foot 10.0 | [lidar, seen ref1] |
| Round blocks | quarter ellipses 6.6 (S) and 6.2 (E) x 7.2 m, out to o 16.2; straight wall 10.4 m further | deck 7.3 | [plan F01, OSM, seen ref1] |

The LiDAR raster sits about 0.8 m further toward the field than OSM and the photos; o values are corrected for it.

## Faces

- NW [seen sv_nw, sv_w]: siding, stripe at 4.2, a second one at 6.05 in the bay, pilasters, emblem sign panel, red louvre with two dividers over
  the entrance. N end: dark loading opening [seen through trees, extent inferred].
- SW [seen sv_w]: four ground windows and two F02 windows with red frames, low stripe at 0.95 between the ground windows, emblem sign panel.
- NE [seen sv_ne]: two ground and two F02 windows with red frames, small 3 x 2 pane window, blank sign panel.
- SE [seen ref2, sv_se_sphere]: see the table above. Glass joints every 3 m [inferred]. The wall behind the patio is the box siding [seen
  sv_se_sphere: pale, vertically ribbed]; doors in it are not visible and not modelled.
- Roof [seen ref1]: pale blue-grey membrane, red coping, pipe runs, guard rail round the hatch, six small vents.

## Known gaps

- NW and SW sign panels carry the Calgary 1988 snowflake and Olympic rings; "CENTRE DES BÉNÉVOLES OLYMPIQUES" in red
  right of the NW bay [seen sv_nw, sv_w, Jun 2024]: drawn. The NE panel is mostly behind a tree, so it stays blank.
- Canopy: "TELUS Patio" between two team logos [seen sv_se_sphere Oct 2022, ref1, ref2 May 2024; no newer picture]. The logo is traced
  from small pictures, so only its larger red marks are drawn. "OLYMPIC VOLUNTEER CENTRE" (blurred in ref2, read with the building's name)
  and "CENTRE DES BÉNÉVOLES OLYMPIQUES" in red on the patio edge [seen ref2]. Patio furniture and tents left out (movable).
- The siding's fine vertical ribs are not drawn: they do not show from 25 m.
- The berm is terrain. The app's 16 m terrain stays flat up to 3-4 m from the round blocks, so more of their foot shows than in the photos,
  and the concourse behind them (6.5-7 m in LiDAR) is lower. The window wall and planter foot follow the app's ground.
- The red fence and the paved concourse beside the building are not part of this model.

## Entrances (modelled with `ak.entrance`)

No OSM entrance node within 100 m of the footprint (data/osm_paths.json).

| Entrance | Where | Look | Mark |
|---|---|---|---|
| W corner, NW face | NW face, 3.7-0.5 m before the W corner, on the ground-floor plane | dark storefront, 2 glazed leaves, under the F02 corner, no canopy, no steps, flat threshold | [seen sv_w Jun 2024]; leaf widths [inferred] |

A dark door at the foot of each outside stair, under the terrace [plan F02, inferred look]. No door on the SW and NE faces [seen].
Camera `ent_NW`; before and after in `renders/ent_NW_before_after.jpg`.
