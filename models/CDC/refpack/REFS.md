# CDC reference pack

Child Development Centre, University of Calgary, 3820 24 Avenue NW (completed 2007).
Architect: Kasian Architecture Interior Design and Planning. First LEED Platinum building in
Alberta. Four storeys over a basement parkade (B1), a mechanical penthouse (P1) on the roof.

Marks used below: **[seen]** = visible in a listed photo (all view-only, see
`../refs/SOURCES.md`). **[sat]** = read from the Esri vertical image (view-only). **[plan]** =
read from the floor plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/26809277
(51.0747623, -114.1439867). z = 0 is the ground floor (F01).
Remodelled on archkit (3 LOD tiers, shared PBR materials); the old modelkit script is in git history.
Marks also used: **[lidar]** = NRCan HRDEM 1 m DSM/DTM (2020) via `lidar_heights.py` (datum 1114.40 m asl;
ground +0.0..+0.2 m around the building; `refs/view_only/lidar_heights.txt`).

## Photos

Street View (view-only, Sep 2026, UC Geospatial): sv_S1 (from S, 30.6 / -35.6, heading 0) and sv_S2
(from SSW, heading 20): main S entrance. Saved in `refs/view_only/` (gitignored).

No committable photo exists (see `../refs/SOURCES.md`). View-only: gab1 (from E), gab2 and
ma1 (from SE), gab3 (from SW), uc_hero (E end), sat (roof).

## Plan placement (warning)

`extract_plans.py` IoU vs OSM (layout.json anchored by polygon overlap): 01 0.98, 02 0.83, 03-04 0.88,
B1 0.96, P1 0.23. Only P1 is shifted, not wrongly shaped. Offsets that move each sheet onto the
OSM edges and the roof view:

| Sheet | Shift (x, y) m | Evidence |
|---|---|---|
| 01, B1 | none (< 0.3) | all four outer edges sit on OSM |
| 02-04 | none (< 0.3) | E end 53.7, SE block W face -4.8 [sat -4.4], S face -20.3, N face 20.9 |
| P1 | (+7.6, +0.3) | penthouse box edges in the roof view |

`build.py` uses rings snapped to OSM (and P1 with this shift); `outlines.json` keeps the raw values.

## Massing

- Ground storey F01 = full OSM footprint, z 0-4.6 [plan][seen: ground glazing in gab1, ma1].
- F02-F04 (z 4.6-17.5, 4.3 m storeys) = two blocks [plan 02-04][sat]:
  - W block x -44.7..29.6, y -2.4..20.9 (74 x 23 m).
  - SE block x -4.8..53.7, y -20.3..-1.8 (58 x 18.5 m), joined to the W block over x -4.8..29.6.
- Storey count 4 above ground [seen: ma1, gab2: ground glazing + 3 rows of PV louvres; checker
  ends 4 window rows]. Height about equal to the 18.5 m E end width [seen gab1].
- 1-storey podium pieces [plan 01 vs 02][sat]: NW wing x -53.7..-44.7, y 6.6..22.9; S strip
  x -4.8..38, y -25.2..-20.3 (low glass canopy roof in the image).
- Parapet 0.6 m [inferred].
- Penthouse P1 3.6 m tall, L shape x 10.9..45.6, y -11.7..16.4 [plan P1][sat]. Its middle
  arm (x 29.6..34.8, y -1.8..7.5 after the shift) falls outside the F02 outline, so it is clipped
  [inferred]. Height [inferred]: it is set back and barely shows in the street photos.
- P1 stair box at x -18.6, y 4.2 [plan]; louvred roof monitor x -18.6..10.9, y 1.9..5.9 [sat].
- Dark roof patches at the W end of both blocks (PV or skylights) [sat].
- Not modelled: a lighter roof strip in the image at x 29.6..36, y -1..23 (outside OSM and the
  plans; maybe a parkade-entrance canopy) [sat, unexplained].

## Faces

| Face | Material | Status |
|---|---|---|
| S face of W block (y -2.4) | pre-weathered zinc, window rows, blue PV sunshade louvres at each upper storey | [seen gab3] |
| S face of SE block (y -20.3) | same zinc + PV louvres; ground storefront | [seen ma1, gab2] |
| E end of SE block (x 53.7) | white/grey panel checker with red squares, punched windows, big dark handprint; green ground glazing | [seen gab1, ma1, uc_hero] |
| E face of W block (x 29.6) | same checker, no hand | [seen gab1 background] |
| W face of SE block (x -4.8) | checker | [seen gab3] |
| W end of W block (x -44.7) | checker | [inferred] |
| N faces (y 20.9, y -1.8 east part) | zinc window rows, no PV | [inferred] |
| N ground storey (parkade side) | grey glazing | [inferred] |
| Podium walls | green glazing / storefront, zinc fascia | [inferred] |

## Trim mapping

- Zinc = `ribbon_window` tinted (0.42, 0.47, 0.50): no zinc tile in the kit.
- Checker = `precast_punched_25` (near white) plus `neutral` squares tinted red and grey.
- Handprint = `grey_dark` quads (palm, four fingers, thumb).
- PV louvres = `glass_black` boxes 1.1 m deep.

## Remodel (archkit) additions

Heights [lidar, minus 0.2 m ground]: main roof 18.1 asl-datum = 17.9 incl. parapet (ZR 17.5 + 0.6);
penthouse W block 23.7 -> 6.0 m over ZR; E L 22.3 -> 4.6 m; louvred monitor 19.9 -> 2.2 m; stair 20.1 -> 2.4 m;
NW wing 4.7 -> ground storey 4.6 [plan]. Whole top 25.5 (99th pct 24.5) incl. trees / rooftop units.
LiDAR cells at the south strip read 7.6-11.4 m: trees (the strip is 1 storey [plan][sat]).

### Entrances (all via `ak.entrance`; OSM nodes by position, ids not fetched: Overpass blocked)

| Door | OSM position / tags | Model | Status |
|---|---|---|---|
| main S | (33.3, -25.2) edge 7 u 0.0, entrance=main, wheelchair=yes | dark-brick surround, dark-framed glazed storefront 4.2 m wide (sidelights + transom row), 2 leaves at its right, recess 0.4, flush, no canopy, no steps | position [OSM]; look [seen sv 2026-12-10 sv_S2, sv_S3, sv_Edoor]; opener post [inferred] |
| main E | (38.0, -22.7) edges 8/9, entrance=main | no door: brick wall, 2 teal windows | OSM node only; door absent in sv_E/E2/Edoor [seen sv 2026-12-10]; E end of strip not fully shown [inferred] |
| sign wall | none | free-standing green-glass panels 1.6 m high, pale base, east of the S door | [seen sv 2026-12-10 sv_Edoor, sv_S2]; length 8 m, offset 2.5 m [inferred]. The "glass canopy" over the entry in sv_E is this wall; no canopy over the door [seen sv_S2] |
| exit | (29.6, 1.1) edge 14 u 0.0, entrance=exit | 3 m curtain bay over 3 storeys, narrow 1-leaf glass door at its foot (dark frame), flush grey door 1 m north of the bay, lap zinc wall | look [seen sv 2026-12-10 sv_exitE/E2/E3]; position [OSM]; bay width [inferred] |
| exit | (29.6, 13.6) edge 14 u 12.5, entrance=exit | same | as above; same pattern at both nodes [inferred] |

Before/after of the main entrance: `renders/cmp_ent_S_before_after.jpg` (previous model | now). Street View twin:
`renders/view_only/cmp_sv_S3.jpg` (gitignored; pano 51.0743936,-114.1435527, 20h 90t 80y, camera `VIEWS["sv_S3"]`).

Faces compared with sv photos (2026-12-10): S zinc face of the W/SE blocks, teal ribbon windows [seen sv_Edoor, sv_S3] (glass now teal);
PV louvres per floor [seen]; E face of the W block is lap zinc with bays, not checker [seen sv_exitE2] (changed); E wing
checker with red squares [seen sv_E, sv_exitE2]; ground storey dark brown brick + teal glazing in light frames [seen sv_E, sv_S3].
Window frames stay silver, not white (library colour).

### Still [inferred]
N and far-W faces (no Street View), E end of the lobby strip, which exit node the photos show, Podium fascia, parapet 0.6 m, PV louvre positions at window heads, window rows and sizes on all faces,
red/grey square placement on the checker ends, rooftop units, W end and N faces, glass colours.
