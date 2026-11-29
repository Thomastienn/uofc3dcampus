# ENC reference pack

Engineering Block C (ENC), Schulich School of Engineering, University of Calgary. One of the
original engineering blocks (A-D built 1964-68; concrete panelling went onto Blocks C and D
in 1966, UCalgary news "Engineering complex built block by block"). Interior renewed in 2016
with the CNRL Engineering Complex (Diamond Schmitt + Gibbs Gage), which added a 240-seat
north lecture theatre.

Marks: **[seen]** = visible in a listed photo or aerial (all view-only here). **[drawing]** =
read from the DSAI elevations/sections (view only). **[plan]** = read from `plans/`.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/1174097740
(51.0808702, -114.1317785). **z = 0 is the F01 floor** (as ENA, ENB, END); B1 is z -4.5.
The first pass used z = 0 at B1, which put the S block roof 4.5 m above ENB's F04 roof
although the aerial shows them as one surface.

## References (view only, see `../refs/SOURCES.md`)

| File | Shows |
|---|---|
| vo_esri_top.jpg | Georeferenced roof view (EPSG:3857 export). Footprint, roof layout, plant penthouse, roof unit by the ENB joint. Roofs lean east ~0.18 m per m of height |
| ad_..._reduced_6.jpg | DSAI N, S, E, W elevations of the whole complex (scale ~6.5 px/m at 2000 px) |
| ad_..._reduced_1-5, 7.jpg | DSAI plans and sections |
| kv/*.jpg | KartaView on 32 Ave NW and at the E roundabout: ENC hidden by trees / only ENB's E face |
| uc_*.jpg, rjc_*.jpg, a2o_*.jpg | UCalgary, RJC, Arch2O: interiors, the S facade of Block G, and a glass entrance cube with a cream wall (uc_fac_003, uc_..._004) that could not be placed on ENC (camera fit rms 27 px and a camera inside ENB) |

No CC0 / CC BY / CC BY-SA / PD photo of ENC exists, so `refs/` holds none and no committable
cmp exists. `renders/view_only/cmp_vo_esri_top.jpg` compares the top view with the aerial.

## Plans

`extract_plans.py` IoU: B1 0.855 with OSM; F01-F04 0.24-0.34 because they cover only part of
the footprint. The plan S edge (-37.2 at B1-F02) overlaps ENG's north wall (y -33.7), so the
model stops at -33.6 on all floors; the aerial shows the S block roof ending at the Block G
atrium skylight.

## Massing (z relative to F01)

| Part | Outline | Heights |
|---|---|---|
| S block | x -43..-2.2, y -13.9..-33.6, W jog at y -25.6 [plan, OSM, aerial] | B1 -4.5..0, F01-F04 4.0 m each [inferred storey height], roof 16.0 = ENB F04 roof [seen aerial: one surface], parapet 0.9 m [inferred]. N elevation reads ~26 m above N grade at the top [drawing]; not used, as the drawing scale is uncertain |
| Plant penthouse | 14 x 13 m at (-30, -25) [seen aerial, lean-corrected; drawing x -41..-24] | 5.5 m above the roof [drawing ~6 m] |
| Roof unit | 2 x 5.5 m at (-3.6, -24.2) by the ENB joint [seen aerial; ENB left it to ENC] | 1.5 m [inferred] |
| Middle | x -21.6..8.4, y -13.85..27; B1 only, F01 void [plan] | roof 2.0 (6.5 m above N grade) + 0.7 m parapet [drawing ~7.3 m] |
| F01 room over middle | x 0.4..7.5, y 13.9..21.4 [plan] | to 4.0 [inferred] |
| E strip | x 7.5..20.2, y -8.27..8.7, B1 + F01 [plan] | 4.0 + 0.6 m parapet [drawing: about box height] |
| NE lecture theatre | x 8.4..31.8, y 8.7..37 [plan, OSM, aerial] | 6.0 (10.5 m above N grade) + 0.5 m parapet [DSAI section ~10.6 m; aerial lean ~1.8 m] |

Ground falls ~6.7 m to the north (City of Calgary 3D Buildings, struct 1557085: ground
1109.0-1115.7 m). B1 is at grade on the N and W [drawing], F01 on the S where the block abuts
ENB and ENG. Gaps: E wall x -2.2 (ENB -2.14); middle/E strip S edge y -8.27 (ENB N wall -8.33);
middle S edge y -13.85 (S block -13.9); S edge -33.6 (ENG -33.7); W wall -43.0 (END -43.2).

## Faces

| Face | Content |
|---|---|
| S block N face | Beige precast panels with punched windows [drawing]; the drawing also shows X-braces on the W half (not modelled) |
| S block W, S, E faces | Same precast [inferred]; S and E faces mostly hidden by ENG and ENB |
| Middle, N and W faces | Precast with windows [inferred]; the drawing shows vertical fins on the N face |
| E strip | Glazing on two storeys [drawing] |
| Lecture theatre N and E faces | Glazed above a dark base [drawing] |
| Lecture theatre S and W faces | Cream precast panels [inferred] |
| Roofs | Gravel on the S block, membrane elsewhere [seen aerial: pale roofs]; louvred plant penthouse [drawing] |
