# PF reference pack

Professional Faculties building, University of Calgary, 2800 University Way NW. Opened 9 May 1994 for Law, Nursing, Social Work and
Environmental Design (now SAPL). Interior redevelopment by DIALOG 2019-2022 as part of the
MacKimmie Complex and PF project; the exterior in the 2020 UCalgary photo is the original
brick and precast.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from the
floor plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4976658
(51.0774158, -114.1269645), z = 0 = floor 01 at 1107.6 m asl (viewer base, data/terrain.json -1.7; was the SW court
grade 1105.74 m asl before, which drew the model 1.86 m high). Ground: SW court / MFH forecourt -1.9, S/E -0.3, N +2.8.
Why 1107.6: the LiDAR roofs then fall on a uniform 4.48 m storey pitch (podium roof 8.94 = 03, F03 roof 13.34 = 04,
bar 17.74), the pedway roof (DSM 8.7-9.2) fits F02 = 4.47, and the S doors sit at grade -0.3. Heights quoted below
as "over the court" are LiDAR m above 1105.74; subtract 1.86 for the model frame.

## Photos

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/ref1_aerial.jpg | CC BY 2.5 (Qyd, Wikimedia Commons) | winter oblique aerial from the SSW, ~36 deg down, 400 x 260 crop | SW end and the SE face of the bar: 4 storeys of salmon brick down to a light F01-F02 base on the SW head and the SE face SW half; NE half: lower brick terraces (podium + F03) in front of the bar's SE face; light grey roofs; sloped green glazing on the bar's NW side (SW half) and on the NE half roof; round rooftop units on the SW half; Education Tower and EDC beside it |
| ../refs/view_only/vo_ucalgary_hero.jpg | all rights reserved (UCalgary / Dave Brown) | SW end (frontal) + SE face receding right, from the SSW at ~4 m, ~30 m | 4 storeys. F01-F02: light warm-grey precast frame (piers + deep beam) with large recessed glazing and a 2-storey glazed entrance recess 12-16 m from the W corner. F03-F04: pink-beige brick (mean RGB about 204,178,165) with 8 punched blue-green windows per row on the end face, equal storey pitch. SE face: precast colonnade under brick, 4 storeys for ~50 m, then a lower 3-storey brick wing at far right (NE half) |
| ../refs/view_only/vo_ancillary.jpg | all rights reserved (UCalgary Ancillary) | SW end, frontal, from the plaza | confirms 8 windows per row, precast F01-F02 with a recessed glazed entrance, flat plaza at grade |
| ../refs/view_only/vo_sv_sw.jpg | Google Street View 2014, view only | SW end from the plaza pano (model -55.4,-68.2), heading 35 | salmon-pink brick F03-F04, 8 punched blue-green windows per row, light precast base with glazed entrance; no red-brown brick, no grey ribbon bands |
| ../refs/view_only/vo_sv_se.jpg | Google Street View 2026 (UC Geospatial), view only | SE base | cream precast frame F01-F02 with teal glazing under the brick |
| ../refs/view_only/vo_esri_aerial.jpg | Esri terms | roof, top-down | roofs on three levels match the plan outlines within ~1-2 m; two green glazed skylights; small rooftop units; level-02 link S to EDC |

Not PF: `vo_kv_205625743.jpg` (KartaView, geotag 90 m S of PF, heading unreliable) shows the
salmon fan-shaped Murray Fraser Hall, not PF. The other UCalgary hero images in `view_only/`
are interiors or graphics.

Newer photos, which win over the ones above (2026-12-21 remodel). Street View and Apple Look Around are view only:

| File | Date | Shows |
|---|---|---|
| ../refs/view_only/sv_SWmain.png | Street View, Sep 2026 | SW end: entrance recess behind the corner column, wing ribbons, F03 windows |
| local/refs/outdoor-east/survey_la_mem2_0.jpg | Apple Look Around, seen 2026-12-04 | the whole SW end and the plaza side of the wing |
| local/refs/outdoor-east/mfh_apron_grate_la_N.jpg, _la_W.jpg | Apple Look Around, seen 2026-12-03 | SE face at the bridge, S door, window pattern F01-F03 |
| local/refs/outdoor-east/mfh_terrace_east_la_E.jpg | Apple Look Around, seen 2026-12-03 | NW face over the meadow |
| ../refs/view_only/sv_S.png, sv_SEface.png | Street View, Jul and Jun 2026 | SE face NE of the bridge, start of the glass ribbon |
| ../refs/view_only/sv_Ecorner.png | Street View, Jun 2026 | E corner: glass F02 and F03, SE return of the bar, loading dock, brick service box |
| ../refs/view_only/sv_NEend.png | Street View, Jun 2026 | NE end over the trees: wide windows, precast frame on its N half |
| data/ref/pictometry_2026 (City aerial, 0.094 m/px) | Sep 2026 | roofs, skylights, roof step, copings; the N 25 m are missing |

Coverage per face: SW, SE, E, NW [seen 2026]; NE end [seen 2026, partly behind trees]; N block (walls facing NE, NW and SW at y > 17) and
the walls that stand back on the podium roof [inferred: pattern of the matching face].

Heights (current): NRCan HRDEM 1 m LiDAR (`models/_tools/lidar_heights.py PF`): podium roof 10.9, F03 roof 15.3,
bar roof 19.7 (SW part) and 21.1 (NE of ~74 m along), NE ridge skylight to 25.4, NW sloped glazing
16-24.3, rooftop units ~22. These replace the photo-measured heights below (which were ~4 m low).

Old photo-measured heights: hero (camera fitted on the bar's S and W corners) shows F03 and F04
with equal storey pitch, 4.0 m each when the roof is at 16.5 m and the brick starts at 8.5 m;
the precast base below is at least as tall as the two brick storeys (ground cut off), so
F01 + F02 = 8.5 m is kept. ref1 (camera fitted on 5 bar points, rms 5 px, ~2.2 px/m) agrees
with a 17.3 m parapet top within about 2 m.

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py PF` (storey guess 4.0 m, overridden in build.py).

| Level | Area m² | Outline vs OSM IoU | Notes |
|---|---|---|---|
| B1 | 1214 | 0.21 | basement under the centre, not modelled |
| 01 | 5303 | 0.913 | OSM ring plus a W link to Murray Fraser Hall (x -66..-53) and a N stub (x -12..0, y 14..23); long walls drawn with column notches every ~5.7 m (colonnade) |
| 02 | 4884 | 0.933 | OSM ring plus a level-02 link S to the Education Classroom Block, (13.3,-22.4)-(22.8,-39.0)-(25.8,-37.3)-(16.3,-20.7); 6 interior holes (atria, roofed) |
| 03 | 3513 | 0.697 (setback, expected) | the bar plus the strips between the bar and the 29° podium lines; 18 m² outside OSM |
| 04 | 2521 | 0.503 (setback, expected) | bar rectangle (-30.7,-52.2) (52.7,28.4) (36.1,45.3) (-47.4,-35.2): 23.7 x 116 m at 44°, corner to corner across the podium |

Placement: F01/F02 footprints match OSM (IoU 0.91, centroid offset (-2.6,-0.9) m, caused by
the extra links). F03/F04 lie inside OSM and agree with the aerial roof steps. No correction
applied.

## Massing summary (build.py, archkit)

- **Levels** [measured on sv_SWmain with a fitted camera, within 0.1 m]: window sills 5.2 / 9.62 / 14.05, heads 7.85 / 12.35 / 16.65 (F02-F04).
  The SW plaza is a deck at +1.9 (LiDAR DSM 3.8 over datum; the DTM runs under it at -1.86), the same deck as `PLAZA_Z` in models/MFH.
- **Bays** [plan 01 column notches, confirmed by the fitted Look Around cameras, rms 2-7 px]: piers 1.2 m wide every 6.49 m on the SE and NW faces,
  one short bay of 5.0 m under the bridge (S door).
- **Precast base** [la_W, la_N, la_E]: one storey. Fascia 3.87-5.15, lintel 3.25-3.87, proud piers, two-light windows with a transom, brick panel under each.
- **Brick F02, F03** on the long faces: one 5.1 m window per bay, wide pane, narrow pale panel, wide pane.
- **SW end** [survey_la_mem2_0, sv_SWmain; outline plan 02]: recess 4.55 m wide, 2.5 m deep, 6 m high at the W corner behind one 0.95 m brick column, open to both
  sides, glass back and side walls. S of it a two-storey precast frame up to the F03 sills; brick with 8 windows per row above.
- **S corner** [plans 01 and 02; corner column seen in sv_SWmain and MFH sv_E]: F01 and F02 follow the podium line, F03 and F04 overhang
  them; the two middle columns and the windows behind [inferred].
- **Wing on the plaza** [survey_la_mem2_0, sv_SWmain]: ribbon and single window on F02 and F03, blind precast base with brick infill and wall lamps.
- **E corner** [sv_Ecorner, sv_SEface]: F02 glass from u 66 m of the SE face round to the bar, F03 glass set back (starts where the City aerial shows
  the coping change from cream to metal), pale spandrel panes between dark ones; brick service box, three dock doors.
- **NE end** [sv_NEend, sv_Ecorner, plan 02]: recess behind the E corner column (its side opening is visible from the dock), precast frame over F02 and F03 on the N half.
- **Bridge to EDC** [la_N, sv_S, models/EDC sv_NW]: two precast beams, brick with wide windows; the third window per side [inferred]. Vines not modelled.
- **Roof** [City aerial Sep 2026, lidar]: step across the bar at the podium angle, two mirrored wedge skylights, shaft, two hatches, six cowls, cream copings.
- **Colours**: brick as models/MFH; glass teal, darker and less blue on the shaded ground floor.

## What changed on 2026-12-21

Main entrance moved from the S end to the W corner of the SW end (the OSM node (-46.2, -41.7) agrees); its floor from -1.6 to the deck at +1.9.
S door moved 4 m to under the bridge. NE door moved from 9.6 m along the NE face into the corner recess, floor 0 to 3.8 (ground there is 3.6).
NW notch door floor 0 to 0.7 (lidar ground). All four faces, the base, the glass E corner, the bridge, both skylights and the glass colour are new.

## Not modelled

F01 link rooms under the plaza (only their deck, up to the MFH deck edge), N stub (F01), curved retaining wall and dock at the NE end, planters, vines, B1, other signs.
"PROFESSIONAL FACULTIES BUILDING" (3 lines, pale) on the transom of the door pair under the bridge is modelled [seen SV
Jul 2026, pano 51.0771895,-114.1267531 heading 350; view vo_sv_s_sign].

## Entrances (modelled with `ak.entrance`)

OSM entrance nodes within 30 m (data/osm_paths.json, local frame): (-2.2, 8.4) yes; (46.2, 35.6) yes; (29.5, 39.6) exit, wheelchair=no
(not modelled, exit only); (-46.2, -41.7) yes, hinged, wheelchair=yes, level 0 (SW main); (-55.0, -9.2) yes, hinged, level 0; (-61.3, -12.8), (-74.7, -18.3),
(-68.1, -56.6) and two at (-14.7, 40.9), (24.8, 63.4) are beyond or on neighbouring buildings (MFH link) and not modelled.

| Entrance | Where | Look | Mark |
|---|---|---|---|
| SW main | back wall of the W corner recess, floor 1.9 | light-framed pair with two panes per leaf, sidelights, glass above | [seen sv_SWmain, survey_la_mem2_0] |
| S pair | SE face under the bridge, floor -0.3 | the same leaves, 1.25 m transom, set back about 1 m | [seen sv_S, la_N] |
| W | NW face, last bay, floor -1.6; OSM node (-55.0, -9.2) | pair, transom | glimpsed [sv_Wpath_E/S]; level and look [inferred] |
| NE | back wall of the E corner recess, floor 3.8; OSM node (46.2, 35.6), 6 m away | as SW main | recess [plan 02, sv_Ecorner]; doors [inferred] |
| NW notch | bar wall between the two NW podium parts, floor 0.7; OSM node (-2.2, 8.4) | pair, transom | position [OSM]; look [inferred] |

Cameras: `ent_*` per entrance, `vo_*` at the photo viewpoints (positions fitted, the reported pano positions are 2-10 m off). Set MK_GROUND as noted in build.py.
