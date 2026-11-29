# ENA reference pack

Engineering Block A, Schulich School of Engineering, University of Calgary. 1960s precast block
(A-D built 1964-68), the east wing of the engineering complex. Block G (ENG, 2016) stands
against its west side, ICT's connector touches its NE corner (x 9.1..11.9, y 10.1..14.4), the
courtyard toward ICT lies to the east, the Taylor Institute quad to the south.

Marks: **[seen]** in a listed photo (ref = committable, vo = view-only), **[plan]** from the
floor plans in `plans/`, **[inferred]** deduced, not seen.
Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493217
(51.080257, -114.1314034). z 0 = floor 01.

## Photos

| File | Licence | Viewpoint | Shows |
|---|---|---|---|
| ../refs/ref1_jgcab_se.jpg | CC BY-SA 4.0 | SE, ~120 m, dusk | S and E faces of the south block, pale with vertical ribs, behind trees; roof line |
| vo_ad16.jpg | view only | S, night | S face right of the ENG glass pavilion: tall blank cream panels with the Schulich gear logo, lower step to the E |
| vo_esri_ena.jpg | view only | aerial | roof layout and lean-derived heights |
| vo_dsai_south.jpg | view only | SSW | W end of the S face only |

Coverage: S face 1 committable + 1 view-only; E face (south block) 1 committable, far and partly
behind trees; E face of the north wing, N face: no photo; W face: hidden by ENG; roof: aerial only.

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py ENA`: footprint/OSM IoU 0.91 (01, 02, B1), 0.52 for
03 (south block only) and 0.08 for 04 (the 144 m2 penthouse): partial floors, not placement
errors. The plan west wall sits at x -12, ~1.6 m W of OSM (and overlapping ENG's plan); the
aerial agrees with OSM and ENG, so the OSM ring is used. No offset applied.

## ENG wedge clip

OSM gives ENA the wedge x -21..-10, y 3.4..36 (and a 0.3 m strip along the west wall) that ENG's
floors 02-04 cover (ENG MAIN east face x 36.4 in ENG's frame = x -9.95 here; ENG origin is at
(-46.35, -11.29) in this frame). ENA's plans also draw floors 01-02 over the wedge, but the aerial
shows ENG's roof there. The model cuts the footprint at x = -9.9 along its whole west side
(5 cm gap to ENG's face), so the two meshes do not overlap.

## Massing

| Item | Value | Mark |
|---|---|---|
| South block | OSM ring y -35.3..10.1, x -9.9..11.9, SW notch x < 3.7 for y < -29.1; F01-F03 | [plan] storeys, footprint OSM |
| Storey height | 4.0 m; roof 12.0 + 0.6 m parapet | [inferred]; Esri lean ~5.3 m on the E edge = ~14.8 m above the local E grade, i.e. roof ~12.6 with grade ~2 m below floor 01 |
| North wing | x -9.9..9.1, y 10.15..36.0, F01-F02, roof 8.0 + 0.6 m, gravel | [plan] storeys, [seen] aerial roof; walls extended to z -4 for an exposed B1 [inferred] from the city ground fall to the N and the ~4.4 m lean |
| F04 penthouse | x -9.65..0.1, y -28.85..-15.8 (plan F04, set 0.25 m in), roof 16.2 + 0.4 m | [plan] outline, [seen] aerial, height from lean (~6.5 m) [inferred]; its S face continues the S facade (vo_ad16) |
| NE stair box | x 4.2..8.85, y 30..35.75 on the north wing, top 11.5 | [seen] aerial, height [inferred] |
| Mech unit | x -8..-2, y -1.5..9.5, 2 m louvred | [seen] aerial, height [inferred] |
| Plinth | south block walls start at z -2 | [inferred] (city ground falls E/N from the SW corner, 1115.7 m) |

## Materials

| Face | Tile | Mark |
|---|---|---|
| S faces (y -29.2 and y -35.3) | cream_precast tinted (0.93, 0.9, 0.84), blank | [seen] vo_ad16, ref1 |
| E, N, W faces | precast_punched_25 tinted cream, per storey, jitter | E [seen] ref1 (ribs/piers, windows not resolved); N, W [inferred] (W hidden by ENG) |
| B1 band of the north wing, plinth | cream_precast tinted (0.9, 0.88, 0.83) | [inferred] |
| Penthouse, stair box | cream_precast | penthouse S [seen] vo_ad16, rest [inferred] |
| Roofs | roof_membrane (south block, penthouse), roof_gravel (north wing), concrete inner parapet, grey_mid cap | [seen] aerial |

Not modelled: the Schulich logo (no tile), the vertical ribs (only the punched tile's piers).

## ref1 camera

Not refitted: ENG's fitted camera for the same photo (models/ENG/refpack/REFS.md, rms 7.6 px)
moved into this frame by the ENG origin offset: loc (67.05, -110.89, 1.7), target
(-9.15, -84.19, 19.8), 21.5 mm. In the cmp ENA's roof line height matches; the render places
its W end ~20 px further left than the pale block in the photo (trees hide its true edge).
vo_ad16 cmp (`renders/view_only/`) uses a guessed camera (S at (-36.35, -184, 1.7), 50 mm), so it
is qualitative only: tall cream S wall with the penthouse at left, lower step to the E, as photo.
