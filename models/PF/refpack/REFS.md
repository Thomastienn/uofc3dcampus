# PF reference pack

Professional Faculties building, University of Calgary, 2800 University Way NW. Opened 9 May 1994 for Law, Nursing, Social Work and
Environmental Design (now SAPL). Interior redevelopment by DIALOG 2019-2022 as part of the
MacKimmie Complex and PF project; the exterior in the 2020 UCalgary photo is the original
brick and precast.

Marks: **[seen]** = visible in a listed photo (all view only here). **[plan]** = read from the
floor plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4976658
(51.0774158, -114.1269645), z = 0 at the F01 floor.

## Photos

No committable photo exists (see `../refs/SOURCES.md` for what was searched). View only:

| File | Face / viewpoint | Features |
|---|---|---|
| ../refs/view_only/vo_ucalgary_hero.jpg | SW end face of the bar (frontal, sunlit) plus the SE long face receding to the right; from SSW at ground, ~30 m | 4 storeys. F01-F02: light warm-grey precast frame (piers + deep beam) with large recessed glazing, 2 storeys tall. F03-F04: salmon/pink-beige brick (photo mean about RGB 200,175,164) with punched blue-green windows about 1.9 x 1.7 m on a ~3 m bay, 8 bays across the end. Thin flat parapet with light cap. A lower wing steps down at the far left (NW) and far right (NE) |
| ../refs/view_only/vo_esri_aerial.jpg | Roof, top-down (satellite) | Light grey membrane roofs on three levels; the plan outlines overlay the roofs within ~1-2 m (relief displacement). Two green glazed skylights: a sloped one leaning on the bar's NW face in the SW half, a raised one on the bar roof in the NE half. Small rooftop units. Level-02 link running S to the Education Classroom Block |

Coverage per face: SW end [seen, view only]; SE long face, SW part [seen, view only, raking];
roof [seen, aerial]; NW face, NE end, SE face NE part [inferred].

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

- **Podium F01-F02** [plan, seen]: OSM ring, a parallelogram with long walls at ~29° and short
  ends at ~135°. z 0-8.5, parapet to 9.3. Light precast with large glazing on every face
  [seen on SW/SE; inferred elsewhere].
- **F03** [plan]: the F03 outline, z 8.5-12.5, brick [inferred from the bar's brick].
- **Bar F04** [plan, seen]: 23.7 x 116 m at 44°, 4 storeys, z to 16.5, parapet to 17.3.
  Brick F03-F04 above the precast base [seen SW end].
- **Storey heights** [inferred]: F01 4.5 m, F02-F04 4.0 m each. Only the storey count (4) is
  seen.
- **Skylights** [seen aerial]: sloped glazing on the bar's NW face over the F03 roof, along
  19-39 m from the SW corner, 5 m deep; raised glazed box 19 x 7 x 1.6 m on the bar roof,
  along 73-92 m, 6-13 m in from the SE edge.
- **Links** [plan]: level-02 bridge S (z 4.5-8.5, curtain_grey, cladding [inferred]); F01 W
  link and N stub as 1-storey precast boxes [inferred height].

## Not modelled

Column notches of the F01 colonnade, rooftop units, entrance canopies and signs (unseen
positions), the B1 level.
