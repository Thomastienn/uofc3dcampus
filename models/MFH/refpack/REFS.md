# MFH reference pack

Murray Fraser Hall, University of Calgary, 2800 University Way NW (building 42). Faculty of Law;
completed 1993 as Professional Faculties Building Block B (contractor PCL-Maxam), renamed in 1998.
Sources: `../refs/SOURCES.md`.

## Photos

| File | Licence | View | What it shows |
|---|---|---|---|
| ../refs/ref1_aerial.jpg | CC BY 2.5 (Qyd) | winter oblique aerial from the SSW, ~16 deg elevation | S and SW faces, fan plan curving to the NW, light roofs, 4 storeys over a taller base |
| view_only/vo_uc_hero.jpg | all rights reserved | from the ESE at ~37 m (camera fitted, rms 10.5 px) | E face frontal, S face receding left: salmon-pink brick, square teal windows, white precast colonnade along S F01, white 2-storey portal on the E face (F01 + F02), F04 wall curving back above the S face |
| view_only/vo_swann.jpg | all rights reserved | from the NE across the lawn | NE side: light precast F01 with one row of big dark windows and a precast parapet; F02, F03 and F04 curved terrace walls of blank red-pink brick with cream caps, caged ladders between terraces; N tip block with windows on F02-F04 and a raised mass on top |
| view_only/kv_131275065.jpg | KartaView CC BY-SA, kept view only | under the level-02 pedway, looking E | pedway: thick concrete deck (5 m clearance over a sunken ramp), brick walls with large two-pane windows above |
| view_only/kv_100414401.jpg | KartaView CC BY-SA, kept view only | from the E at ~95 m | E face top and the curved F04 wall, same as the hero |
| view_only/vo_esri.jpg | Esri, view only | near-vertical, leaning ~8 m E at roof height | F04 fan roof with a curved SE edge, three curved terraces stepping down to the NE, stair penthouse at the N tip, rooftop units, paved E plaza with a round skylight, pedway to CHC |

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py MFH` (storey guess 4.0 m, overridden in build.py).

| Level | Area m2 | Outline vs OSM IoU | Notes |
|---|---|---|---|
| B2, B1 | 875, 413 | 0.25, 0.13 | basements, not modelled |
| 01 | 3930 | 0.733 | OSM ring plus rooms under the E plaza (x 23..52, y -23..21); W, SW and S edges match OSM within ~1 m |
| M1 | 1137 | 0.30 | mezzanine inside the tall F01, not modelled separately |
| 02 | 2511 | 0.716 | setback from the NE arc; column notches along the S face; SW pedway toward Craigie Hall C |
| 03 | 2093 | 0.641 | further setback NE; 1 interior hole (ignored, roofed) |
| 04 | 1583 | 0.489 | fan between two concentric arcs, top roof; 1 interior hole (ignored) |

Placement: the low IoUs come from the setbacks and the plaza rooms, not from an offset.
No correction applied.

## Heights

Z = 0 at F01, taken as about 1108.2 m (the SE plaza ground, City 3D grd_elev_max 1108.44).
City of Calgary 3D Buildings: struct 1557106 (MFH + plaza rooms) rooftop 1125.76 m, ground
1105.38-1108.44 m; struct 4897 (pedway) rooftop 1116.89 m.

- Top of parapet 17.55 m [City 3D: 1125.76 - 1108.2 = 17.6].
- F01 = 1.7 x an upper storey [seen hero, window-row spacing on the E face]: F01 top 6.0,
  F02 9.55, F03 13.1, F04 16.65, parapet 0.9.
- Pedway roof 8.7 [City 3D 1116.89]; concrete deck 5.0-6.0.
- Ground falls ~3 m to the E (plaza rooms) and to the SW ramp under the pedway [City 3D, KartaView]:
  walls run down to z -1.5, the plaza block to -2.5.

## Per face

**E face (x = 23, y -36..-12)** - F01 tall glazing [seen hero]; F02 white precast portal frame
over the whole F02 E wall [seen hero]; F03-F04 brick with punched windows [seen hero, kv]. N of
y = -12 the lower F01/F02 part steps back [seen hero, plan].

**S face (y = -36)** - F01 white colonnade with dark glazing [seen hero, aerial]; F02-F03 straight
brick face with windows; F04 wall curves back from the SE corner [seen hero, kv, Esri].

**SW face** - brick with rows of windows on F02-F04 [seen Esri oblique, aerial]; F01 1-storey
corner x -26..-11 [seen aerial].

**NE side (curved terraces over the lecture theatres)** - F01 light precast with one row of big
windows [seen Swann]; F02, F03, F04 arcs are blank brick with cream caps [seen Swann, Esri].
F02 has a few low windows in places [seen Swann, not modelled].

**N tip (x -23..-11, y 9..19)** - brick with windows on F02-F04 [seen Swann]; stair penthouse
about 5 x 4.5 x 3 m on the F04 roof [seen Esri box, Swann; size inferred].

**NW face (-43,3)-(-23,14)** - [inferred] brick with windows like the SW face (only its top edge
is seen in Esri).

**E plaza rooms (x 23..52)** - paved plaza with a round skylight on top [seen Esri]. Modelled as a
low concrete block z -2.5..0.4; its exposed E wall height and top level are [inferred]. Its N tip
stops 0.6 m short of the PF ground link (PF models that link).

**SW pedway at level 02** - City 3D outline (3.6 m wide, ~13.8 m long to CHC). Only the MFH half
is modelled (ends ~6.9 m short of CHC, CHC models none of it). Concrete deck fascia and brick with
large windows [seen KartaView]; the CHC half is unseen.

**Roofs** - light membrane, parapets with a cream cap [seen aerial, Esri]; small rooftop units
not modelled.

## Tiles

F01 `precast_punched_60` x 0.97 (white frame + glazing, one row, not stacked); F02 E wall same
(portal); F02-F04 windowed walls `precast_punched_25` x (1.0, 0.80, 0.76) salmon-pink; NE terrace
walls and penthouse `brick_buff` x (1.0, 0.78, 0.80); parapets `stucco` pink or `cream_precast`;
plinth, pedway deck, plaza `concrete`; roofs `roof_membrane`. Flush faces (S, E, SW) carry no
parapet band on the lower floor, so no coplanar overlap. No tile for brick with square windows in
pairs: tinted light precast stands in.
