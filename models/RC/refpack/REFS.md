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
| Google Street View | tried 2026-12 | failed: every pano near RC rendered black in agent-browser (headless and headed); no UC Geospatial photo sphere near RC on the coverage layer; the pano thumbnail endpoint returned 403 (not bypassed) |

## Heights [lidar]

- Ground: N, NW, W 0; E -0.3 to -0.7; S tip -1.4. Walls start at a fitted grade plane
  `0.00106 x + 0.01845 y - 0.50` (rms 0.26 m) minus 0.3 m. Kit renders sit on z 0, so the S
  grade drop shows only in the viewer.
- Ring flat gravel roofs 4.8 (DSM peak, 640 m2), parapet top 5.4.
- Hall: walls t = +-12.5 m about the ridge, gable part s = +-16 m; eave 9.6, ridge 16.3 (DSM
  ridge 16.2-16.4 for 30 m). Beyond each gable a full-width lean-to roof falls from 9.6 to 5.4
  over 5.5 m (DSM is constant across the width there and falls 0.8 m per m along the axis).
- Great Hall wing: walls on the OSM NW face, 15.1 m deep; eave 5.6, ridge 9.7 (DSM 9.2-9.7).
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

- Walls everywhere: white panels with horizontal reveal lines over a tan block base ~1.4 m
  [seen ref2, UC aerial]. Coping white [seen].
- NW (wing road face): clerestory ribbon under the eave, three pairs of tall narrow windows
  [seen UC aerial; count inferred].
- Wing SW gable end: one gridded window at base height [seen ref2]. Gable triangles white [seen].
- W pavilion: blank faces with one tall slot on each long face [seen UC aerial].
- WSW faces on University Gate: two pairs of tall windows (hall side), two double windows (S
  block) [seen UC aerial, low detail]; SW service door [inferred].
- S/SSE faces (parking): double windows [seen ref1 at very low resolution; layout inferred].
- NE face to the plaza: two double windows [inferred]. Main entrance doors and canopy on the
  short ENE wall beside the octagon [plan; look inferred].
- Octagon: tall lobby windows on its long facets [seen UC aerial].
- E faces against the Reeve Theatre: blank [inferred, hidden].
- Rooftop: a few vents and hatches only [seen UC aerial]; positions [inferred].

## Materials

- Walls `cf_stucco`; base `cf_sandstone` x (0.86, 0.80, 0.70); coping, fascias, canopy
  `cf_trim_white`; flat roofs `cf_roof_gravel`; hall roof `cf_ribbed_silver`; wing and pyramid
  roofs `cf_ribbed_silver` x (0.84, 0.88, 0.96) (blue-grey) [seen]; glass `cf_glass_dark`,
  frames `cf_mullion_silver`; vents `cf_rooftop_mech`.

## Known gaps

- No ground photo of the E, NE or S faces; window layout there is inferred.
- ref2 suggests the pavilion core rises a little above its W arm; LiDAR puts the arms at the
  same level (the W arm is under trees), so the whole cross is one block.
- Hall roof seams and wall panel joints come from textures only.

## Entrances (modelled with `ak.entrance`; no eye-level photo of RC found, all looks are [inferred])

| Entrance | Where | Look | Mark |
|---|---|---|---|
| Main (NE) | MAIN wall 16, the short ENE wall beside the octagon; OSM node `entrance=main` at (10.0, 15.6), its S end | 2 glazed leaves, transom, 0.3 m recess, flat white canopy 1.6 m out | position [OSM, plan]; look [inferred] |
| W | LINK wall 3, in the notch between the pavilion and the wing | 2 glazed leaves, transom, 0.3 m recess, no canopy | position [plan marker]; look [inferred] |
| E | end wall of the NE link, OSM node (31.2, 1.5) `door=double`, level 0 | 2 glazed leaves, transom, 0.3 m recess, 3 steps down to grade -0.44 | position [OSM]; look [inferred] |
| SW service | MAIN wall 3, u 3.9-5.9 | 2 solid leaves | position and look [inferred] |

Entrance floors sit at z = 0 (the old door geometry stood at the local grade, -0.2 on the NE). Cameras `ent_NE`, `ent_W`,
`ent_E`, `ent_SWsvc`; before/after of the main entrance `renders/ent_NE_before_after.jpg` (hand-made door | `ak.entrance`).
The W camera sits in the 1.9 m wide notch. The E steps are hidden under the render ground (z = -0.02).
