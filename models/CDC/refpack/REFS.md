# CDC reference pack

Child Development Centre, University of Calgary, 3820 24 Avenue NW (completed 2007).
Architect: Kasian Architecture Interior Design and Planning. First LEED Platinum building in
Alberta. Four storeys over a basement parkade (B1), a mechanical penthouse (P1) on the roof.

Marks used below: **[seen]** = visible in a listed photo (all view-only, see
`../refs/SOURCES.md`). **[sat]** = read from the Esri vertical image (view-only). **[plan]** =
read from the floor plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/26809277
(51.0747623, -114.1439867). z = 0 is the ground floor (F01).

## Photos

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
