# PF reference pack

Professional Faculties building, University of Calgary, 2800 University Way NW. Opened 9 May 1994 for Law, Nursing, Social Work and
Environmental Design (now SAPL). Interior redevelopment by DIALOG 2019-2022 as part of the
MacKimmie Complex and PF project; the exterior in the 2020 UCalgary photo is the original
brick and precast.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from the
floor plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4976658
(51.0774158, -114.1269645), z = 0 at the F01 floor.

## Photos

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/ref1_aerial.jpg | CC BY 2.5 (Qyd, Wikimedia Commons) | winter oblique aerial from the SSW, ~36 deg down, 400 x 260 crop | SW end and the SE face of the bar: 4 storeys of salmon brick down to a light F01-F02 base on the SW head and the SE face SW half; NE half: lower brick terraces (podium + F03) in front of the bar's SE face; light grey roofs; sloped green glazing on the bar's NW side (SW half) and on the NE half roof; round rooftop units on the SW half; Education Tower and EDC beside it |
| ../refs/view_only/vo_ucalgary_hero.jpg | all rights reserved (UCalgary / Dave Brown) | SW end (frontal) + SE face receding right, from the SSW at ~4 m, ~30 m | 4 storeys. F01-F02: light warm-grey precast frame (piers + deep beam) with large recessed glazing and a 2-storey glazed entrance recess 12-16 m from the W corner. F03-F04: pink-beige brick (mean RGB about 204,178,165) with 8 punched blue-green windows per row on the end face, equal storey pitch. SE face: precast colonnade under brick, 4 storeys for ~50 m, then a lower 3-storey brick wing at far right (NE half) |
| ../refs/view_only/vo_ancillary.jpg | all rights reserved (UCalgary Ancillary) | SW end, frontal, from the plaza | confirms 8 windows per row, precast F01-F02 with a recessed glazed entrance, flat plaza at grade |
| ../refs/view_only/vo_esri_aerial.jpg | Esri terms | roof, top-down | roofs on three levels match the plan outlines within ~1-2 m; two green glazed skylights; small rooftop units; level-02 link S to EDC |

Not PF: `vo_kv_205625743.jpg` (KartaView, geotag 90 m S of PF, heading unreliable) shows the
salmon fan-shaped Murray Fraser Hall, not PF. The other UCalgary hero images in `view_only/`
are interiors or graphics.

Coverage per face: SW end [seen: ref1, hero, ancillary]; SE face, both halves [seen: ref1,
hero]; roof [seen: ref1, Esri]; NW face and NE end [inferred] (no photo found).

Photo-measured heights: hero (camera fitted on the bar's S and W corners) shows F03 and F04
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

## Massing summary

- **Podium F01-F02** [plan, seen]: OSM ring, z 0-8.5. Where the 4-storey walls rise flush from
  the ground (bar SW head, SE 29 deg wall, NE end) the base is light precast with punched and
  recessed glazing [seen SW, SE; NE end inferred]; a 2-storey glazed entrance on the SW end,
  u 12-16.5 m of the S edge [seen hero]. Where the podium stands free with a terrace above
  (SE side of the NE half, NW side) it is salmon brick with punched windows and a brick parapet
  to 9.3 [seen SE ref1 + hero far right; NW inferred].
- **F03** [plan, seen]: the F03 outline, z 8.5-12.5, salmon brick [seen ref1, hero].
- **Bar F04** [plan, seen]: 23.7 x 116 m at 44 deg, 4 storeys, z to 16.5, parapet to 17.3,
  brick F03-F04 [seen].
- **Storey heights**: F03, F04 4.0 m [seen, hero ratio]; F01 4.5 + F02 4.0 [inferred split,
  total consistent with hero and ref1].
- **Colours**: brick `brick_punched_buff` tinted (0.93, 0.9, 1.0) toward the hero's pink-beige;
  roofs `roof_membrane` x 0.86 light grey [seen ref1, Esri].
- **Skylights** [seen aerial, ref1]: sloped glazing on the bar's NW face over the F03 roof, along
  19-39 m from the SW corner, 5 m deep; raised glazed box 19 x 7 x 1.6 m on the bar roof,
  along 73-92 m, 6-13 m in from the SE edge.
- **Links** [plan]: level-02 bridge S to EDC (z 4.5-8.5, curtain_grey, cladding [inferred]);
  F01 W link and N stub as 1-storey precast boxes [inferred height].

## Not modelled

Column notches of the F01 colonnade, round rooftop units (seen ref1, small), the raised plaza
and railing W of the SW entrance, entrance canopies and signs (unseen
positions), the B1 level.
