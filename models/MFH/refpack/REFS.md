# MFH reference pack

Murray Fraser Hall, University of Calgary, 2800 University Way NW (building 42). Faculty of Law;
built as Professional Faculties Building Block B, renamed in 1998. Sources: `../refs/SOURCES.md`.

## Photos

| File | Licence | View | What it shows |
|---|---|---|---|
| ../refs/ref1_aerial.jpg | CC BY 2.5 (Qyd) | winter oblique aerial from the SSW, ~16 deg elevation | S face and the SW face, the fan-shaped plan curving to the NW, flat light roofs, 4 storeys with a taller glazed base, salmon walls |
| view_only/vo_uc_hero.jpg | all rights reserved | from the SE at ground, ~20 m | S face (left) and E face (right): white precast frame and colonnade with dark glazing at F01, salmon-pink smooth panels with square teal punched windows on F02-F04, 2-storey lower part at the N end of the E face |
| view_only/vo_esri_aerial.jpg | Esri, view only | vertical | main roof on the F04 fan, three curved roof terraces stepping down to the NE, plaza with a round skylight E of the building |

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py MFH` (storey guess 4.0 m, overridden in build.py).

| Level | Area m2 | Outline vs OSM IoU | Notes |
|---|---|---|---|
| B2, B1 | 875, 413 | 0.25, 0.13 | basements, not modelled |
| 01 | 3930 | 0.733 | OSM ring plus rooms under the E plaza (x 23..52, y -12..20: lecture room 154 under the round skylight); W, SW and S edges match OSM within ~1 m |
| M1 | 1137 | 0.30 | mezzanine inside the tall F01, not modelled separately |
| 02 | 2511 | 0.716 | setback from the NE arc; column notches along the S face; SW pedway toward Craigie Hall C |
| 03 | 2093 | 0.641 | further setback NE; 1 interior hole (ignored, roofed) |
| 04 | 1583 | 0.489 | fan between two concentric arcs, top roof; 1 interior hole (ignored) |

Placement: the low IoUs come from the setbacks and the plaza rooms, not from an offset.
No correction applied.

## Heights

Z = 0 at F01. F01 top 5.0, F02 8.8, F03 12.6, F04 16.4, parapet 0.9, top 17.3 m.
F01 is taller than the upper storeys [seen aerial + hero, ratio estimated]. Total height checked
against the aerial fit (~17 m) [seen].

## Per face

**S face (y = -36, x -11..23)** — F01 white precast frame, dark glazing, colonnade [seen hero, aerial];
F02-F04 salmon-pink smooth panels with square punched windows [seen hero]; parapet [seen].
White portal frame rising through F02 at the SE corner [seen hero, not modelled].

**E face (x = 23, y -36..-12)** — same materials [seen hero]. N of y = -12 the 2-storey F01/F02
part steps down [seen hero, plan].

**SW face (OSM straight edge, x -43..-21)** — F01 full-length; upper floors on the F02/F03
straight edge and the F04 arc [plan]; salmon walls with windows [seen aerial, low detail].
The 1-storey F01 corner x -26..-11 S of the F02 notch [seen aerial].

**NW end (x -43..-14, y 3..19)** — [inferred] same salmon panels and white base.

**NE side (curved terraces over the lecture theatres)** — F02, F03, F04 arcs step down to the
NE [plan, seen Esri roof]; wall materials [inferred] same as the S face.

**E plaza rooms (x 23..52)** — under the plaza at about grade [plan, seen Esri]; not modelled.

**SW pedway at level 02** — prism F01 top to F02 top on the plan outline, grey curtain wall
[inferred]; its far end may overlap the Craigie Hall C model.

**Roofs** — light membrane, parapets with a cream cap [seen aerial]; rooftop units not modelled.

## Tiles

F01 `precast_punched_60` x 0.97 (white frame + glazing); F02-F04 `precast_punched_25` x
(1.0, 0.80, 0.76) salmon-pink; parapets `stucco` same tint; roofs `roof_membrane`; pedway
`curtain_grey`. No exact tile for the salmon panels: light precast tinted.
