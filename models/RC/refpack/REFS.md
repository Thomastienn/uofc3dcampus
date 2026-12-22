# RC reference pack

Rozsa Centre, University of Calgary, 206 University Court NW (opened 1997). Architect: Culham
Pedersen Valentine. Music performance and teaching building: Eckhardt-Gramatté Hall (the big
gabled box), Husky Oil Great Hall (the NW wing), Evans Room. No exterior renovation found in
news or ucalgary.ca pages up to late 2026, so the 2012 aerial and the 2018 street frame still apply.

Marks: **[lidar]** = NRCan HRDEM 1 m DSM/DTM (2020). **[sat]** = Esri World Imagery (vertical).
**[seen]** = visible in a listed photo. **[plan]** = UCalgary floor plans / campus map.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4976661
(51.0764773, -114.131518). z = 0 = N entrance grade = LiDAR datum (1107.80 m) + 1.5 m.

## Sources (see `../refs/SOURCES.md`)

| Source | Date | Shows |
|---|---|---|
| ref1_qyd_aerial.jpg (Commons, CC BY 2.5) | winter, 2000s | S and W faces, hall roof, low resolution |
| ref2_kv_229548021.jpg (KartaView, CC BY-SA 4.0) | 2018-04-19 | W pavilion, wing SW gable, tan base, window grid |
| UCalgary aerial from the W (view only) | 2012-08 | all roofs, NW wing face, pavilion, octagon, S block SW face |
| Esri World Imagery (view only) | recent | roof layout and colours |
| NRCan HRDEM LiDAR (view only) | 2020 | every height and the ground slope |
| Google Street View, UC Geospatial (view only): sv_*.png here, `RT/refs/view_only/sv_N_west.png` | 2026-07 | S and SW faces, N faces of the link and the E block, E door |
| City of Calgary aerial, 0.094 m/px (view only) | 2026-09 | roof colours, wing gable set back, planter, no units on the gravel roofs |

## What changed on 2026-12-21

Cameras were fitted to 4-12 known corners per photo; every u and z below is read from those fits (+-0.4 m).

- Stone base: one level top at z 1.5 all round (fits: 1.35-1.7), so 3 m of stone at the S yard and 1.5 m at the N doors.
  It was 1.4 m above the local grade. Untinted `cf_sandstone`, ledge on top [seen sv_S_door_zoom, sv_SW_zoom, 2026-07].
- Walls: smooth white panels (`cf_trim_white`), was blotchy cream stucco; joints 1.1 m under the parapet, and at the
  window heads on the S and W faces [seen, 2026-07].
- NE link: white wall over stone with one 3 x 4 pane window, was a glazed corridor [seen sv_N_h165, 2026-07].
- NE face: two windows 2.5 x 2.3 m, 2 x 4 panes. The narrow windows in sv_N_h165 are these two seen at a flat angle:
  RT sv_N_west shows them from the front, and both fits give the same u [seen, 2026-07].
- S face: 6-pane window down to the dock level, two 4-pane windows [seen sv_S_face, 2026-07].
- SW face: two 2 x 2 pane windows [seen sv_SW_zoom, 2026-07; width UC aerial, 2012].
- Service doors moved 4 m E along the wall, onto one dock with steps, pipe rail, bollards and a louvre
  [seen sv_S_door_zoom, 2026-07; dock depth inferred].
- Great Hall wing: gable 12 m wide, 1.9 m behind a road wall with its own parapet (z 5.0), its eave over the strip
  between; tan post at each gable end [seen UC aerial, 2012; City aerial, 2026-09; SW post also ref2, 2018].
  Was one gable over the full 15 m depth.
- Wing road face: windows 2, 8 and 2 lights wide, 4 rows [seen UC aerial, 2012; the hedge hides them in 2026].
- Pavilion and octagon windows, one window at the N end of the University Gate wall [seen UC aerial, 2012; ref2, 2018].
- Roofs: plain light grey metal, grey-tan gravel (`cf_aggregate`: City aerial reads 156-164, 149-158, 131-139); five
  inferred rooftop units removed, one hatch kept [seen City aerial, 2026-09].

## Heights [lidar]

- Ground: N, NW, W 0; E -0.3 to -0.7; S tip -1.4. Walls start at a fitted grade plane
  `0.00106 x + 0.01845 y - 0.50` (rms 0.26 m) minus 0.3 m. Kit renders sit on z 0, so the S
  grade drop shows only in the viewer.
- Ring flat gravel roofs 4.8 (DSM peak, 640 m2), parapet top 5.4.
- Hall: walls t = +-12.5 m about the ridge, gable part s = +-16 m; eave 9.6, ridge 16.3 (DSM
  ridge 16.2-16.4 for 30 m). Beyond each gable a full-width lean-to roof falls from 9.6 to 5.4
  over 5.5 m (DSM is constant across the width there and falls 0.8 m per m along the axis).
- Great Hall wing: road wall on the OSM NW face, parapet 5.0 [UC aerial fit]; gable behind it, eave 5.6, ridge 9.7 (DSM 9.2-9.7).
- W pavilion (whole OSM cross): roof 5.9, parapet 6.6 (DSM 6.2-6.7 on the arms); square
  pyramid 7 m, apex 9.1 at (-27.85, 2.85).
- Link between pavilion and wing: roof 5.8, parapet 6.3 (DSM 6.2-6.4).
- N entrance octagon: parapet 6.3; square pyramid 5 m, apex 9.4.
- E block against the Reeve Theatre (x > 21.4, y -18.5..-3.5): roof 6.4, parapet 6.8.
- NE entrance link (x > 21.4, y > -3.5): roof 3.4 (DSM 3.3-3.6), parapet 3.7.

## Plans and placement [plan]

- Floor 01 vs OSM IoU 0.924: OSM footprint used. The OSM E part (x > 21.4) belongs to the RC
  way although the plan greys it out (Reeve Theatre side); kept at its LiDAR heights.
- B1 = hall stalls and stage, below ground; 02 = hall balcony only. Not modelled.
- Entrances from the campus map markers: NE beside the octagon (main), W in the link notch,
  E through the NE glazed link.

## Faces

- Window table with the source of each: `WINDOWS` in `build.py`. Blank: wing SW gable end [seen UC aerial], pavilion SSE
  face [seen ref2], E faces against the Reeve Theatre [inferred, hidden].
- No window is drawn where no photo shows one: octagon N and E facets, the University Gate wall behind the spruces.

## Materials

- Walls, coping, frames of the windows `cf_trim_white`; base `cf_sandstone`; gravel `cf_aggregate`; metal roofs
  `cf_ribbed_silver` x (1, 0.99, 0.94); glass `cf_glass_dark`; door frames `cf_mullion_silver`; concrete =
  `cf_trim_white` x (0.72, 0.71, 0.67). In lo, stone and gravel are tinted wall material (3 materials).

## Known gaps

- No photo from 2020 or later of the pavilion, the wing road face or the main door; the 2012 and 2018 photos stand in.
- The library ashlar has 0.6 x 0.3 m blocks; the real split-face courses are smaller and random.
- sv_N_main_far shows a tan pier about 2 m wide behind the octagon, near the wing NE gable; not placed, not modelled.
- The app stands RC on y -1.5 (10th percentile of the ground around it, `data/terrain.json`), but z 0 here is 1109.3 m =
  y 0, the N door grade. So the app shows the S yard at z 0 instead of -1.4 and buries the lower 0.75 m of the S doors.
  Fix: an RC entry in `data/floor_levels.json` (`floor01_y` 0.0), not a change to this model.
- ref2 suggests the pavilion core rises a little above its W arm; LiDAR puts the arms at the
  same level (the W arm is under trees), so the whole cross is one block.
- Hall roof seams and wall panel joints come from textures only.

## Entrances (modelled with `ak.entrance`; S service face checked against Street View Jul 2026 UC Geospatial, view-only)

| Entrance | Where | Look | Mark |
|---|---|---|---|
| Main (NE) | MAIN wall 16, the short ENE wall beside the octagon; OSM node `entrance=main` at (10.0, 15.6), its S end | 2 glazed leaves, transom, 0.3 m recess, flat white canopy 1.6 m out | position [OSM, plan]; look [inferred] (door hidden by trees in sv_N_main_far / sv_N_h165) |
| W | LINK wall 4, in the notch between the pavilion and the wing | 2 glazed leaves, transom, 0.3 m recess, no canopy | position [plan marker]; look [inferred] (no photo) |
| E | end wall of the NE link, OSM node (31.2, 1.5) `door=double`, level 0 | 2 leaves of 2 x 5 small panes, side lights, transom, set back 0.6 m beside a square stone-and-white pier; no canopy; 2 risers | position [OSM]; look [seen RT sv_N_west, 2026-07] |
| S service, steel door | MAIN wall 4, u 7.75-8.8, floor -0.75 | grey steel leaf, head level with the stone top | [seen sv_S_door_zoom, 2026-07] |
| S service, dock | MAIN wall 4, u 9.55-12.4, floor -0.75 | yellow roll-up door 2.85 x 4.05 m, 0.5 m recess; dock 6.9 m long, steps and rail on its W end | [seen sv_S_door_zoom, 2026-07]; dock depth 1.9 m [inferred] |
| SW service door | MAIN wall 3 | REMOVED: photos of the SW wall show windows only | absence [seen sv Jul 2026 sv_SW_zoom] |

Cameras `ent_NE`, `ent_W`, `ent_E`, `ent_S`; before/after of the main entrance `renders/ent_NE_before_after.jpg` (hand-made door | `ak.entrance`; main entrance unchanged this pass).
The W camera sits in the 1.9 m wide notch. The E and S steps and the S dock foot are hidden under the render ground (z = -0.02; the S grade is -1.35).
View-only cameras (`VIEWS`, `renders/view_only/`): sv_N_h165, sv_N_west (photo in RT), sv_S_face, sv_S_door_zoom,
sv_SW_zoom, vo1_uc_aerial, all fitted; sv_N_main_far is not. Render them with `MK_GROUND=-1.45`.

## Still [inferred]

Main and W entrance looks (no photo), main canopy, dock depth, steps at the E door.
