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

Coverage per face: SW end [seen: ref1, hero, ancillary, SV 2014]; SE face, both halves [seen: ref1,
hero]; roof [seen: ref1, Esri]; NW face and NE end [inferred] (no photo found).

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

- **Podium F01-F02** [plan, seen]: OSM ring, z -2.0-8.94 (F02 at 4.47 [inferred, pedway lidar]); the walls run down
  to the sunken court on the W/SW (MFH E forecourt, -1.9 [lidar]), the SW glazed entrance from -1.6 (court grade at its doors). Light precast with
  recessed glazing where the bar/F03 walls rise flush; 2-storey glazed SW entrance u 12-16.5 m
  [seen hero, SV]. Elsewhere salmon brick with punched windows, brick parapet +0.6.
- **F03**: F03 outline, z 8.94-13.34, salmon brick. **Bar**: SW part to 17.74, NE part (past 74 m) to 19.14 [lidar].
- **Colours**: `cf_brick_buff` tinted (1.0, 0.9, 0.97) toward the salmon-pink seen [SV, hero].
  The audit's "deep red-brown brick with grey ribbon windows" is not borne out by SV 2014/2026.
- **Skylights** [ref1, Esri, lidar]: NW sloped glazing along 20-43 m; NE gabled roof light along
  75-95 m by the SE edge; two round rooftop units.
- **Links**: level-02 pedway S to EDC (z 4.47-8.87, lidar roof 8.7-9.2; precast [inferred cladding]); elevated, open under.

## Not modelled

F01 W link to Murray Fraser Hall (the "white glazed SW box": no photo evidence) and the N stub
(F01 only, N grade +4.7 m), column notches, raised plaza and railing, canopies and signs, B1.

## Entrances (modelled with `ak.entrance`)

OSM entrance nodes within 30 m (data/osm_paths.json, local frame): (-2.2, 8.4) yes; (46.2, 35.6) yes; (29.5, 39.6) exit, wheelchair=no
(not modelled, exit only); (-46.2, -41.7) yes, hinged, wheelchair=yes, level 0 (3.9 m off the SW face; not modelled, see gaps);
(-55.0, -9.2) yes, hinged, level 0; (-61.3, -12.8), (-74.7, -18.3), (-68.1, -56.6) and two at (-14.7, 40.9), (24.8, 63.4) are
beyond or on neighbouring buildings (MFH link) and not modelled.

| Entrance | Where | Look | Mark |
|---|---|---|---|
| SW main | SW end, wall from vertex (-43.0, -39.3), u 12-16.5, floor -1.6 (court) | 2 glazed leaves (a pair) at the base of a 2-storey glazed bay, sidelights, transom, 0.3 m recess, brick wall around the bay | 2 doors, full-height glazed bay, brick (not precast) wall at the SW end base [seen sv 2026-09]; recess depth, door width [inferred] |
| S pair | S face, wall from vertex (1.4, -29.0), u 8.2-10.6, floor -0.3 | 2 leaves, dark transom, light frames, 0.3 m recess, under the pedway bridge; brick sill band under the wide ground windows | look [seen sv 2026-07 sv_S]; position +-2 m, steps and mat omitted [inferred] |
| W | wall from vertex (-49.4, -8.8), u 1.45-3.7; OSM node (-55.0, -9.2) | 2 leaves, transom, 0.3 m recess, floor on the court | pair of light-framed doors in a sunken court glimpsed [seen sv 2026-09 sv_Wpath_E/S]; level, recess, transom [inferred] |
| NE end | wall from vertex (46.2, 35.6), u 0.3-2.6; OSM node (46.2, 35.6) | 2 leaves, transom | position [OSM, shifted onto the wall]; look and floor 0 [inferred] |
| NW notch | wall from vertex (-0.6, 10.1), u 0.1-2.3; OSM node (-2.2, 8.4) | 2 narrower leaves, transom | position [OSM, shifted onto the wall]; look and floor 0 [inferred] |

Not seen, still [inferred]: NE door, NW notch door, W door detail, SE-face podium pier rhythm (photo bays 3-5 m, model 3.2 m pitch), S pair steps and mat.
SE face ground floor: wavy orange-brick sill band under wide dark glazing between pale precast piers; modelled as a flat brick band [seen sv 2026-06 sv_SEface].
View-only cams `vo_sv_swmain` (heading 45, approximate: tower sits right in the photo) and `vo_sv_s`; cmps in renders/view_only/ (gitignored).
Gaps: the OSM SW node (-46.2, -41.7) conflicts with the SW main position taken from the hero photo (about 14 m apart), unresolved
without photos; the SW end may carry a second door near the W corner. No eye-level photo of the NE, NW or W doors exists locally.
Cameras `ent_SW`, `ent_W`, `ent_NE`, `ent_NW` (SW/W renders use a ground lowered to -1.9 via `MK_CAMS`);
before/after `renders/ent_SW_before_after.jpg` (left: now, 2 doors, brick base; right: before, 4 doors, precast base). Added `ent_S`.
