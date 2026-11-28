# ENC reference pack

Engineering Block C (ENC), Schulich School of Engineering, University of Calgary. One of the
original engineering blocks (A-D built 1964-68; concrete panelling went onto Blocks C and D
in 1966, UCalgary news "Engineering complex built block by block"). Interior fully renewed
in 2016 with the CNRL Engineering Complex (Diamond Schmitt + Gibbs Gage), which added a
240-seat north lecture theatre.

Marks: **[seen]** = visible in a listed photo (here only view-only material). **[plan]** =
read from `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/1174097740
(51.0808702, -114.1317785). z = 0 is the B1 floor.

## Photos

No committable photo exists (see `../refs/SOURCES.md` for what was searched). View-only:

| File | Shows |
|---|---|
| vo_esri_aerial.jpg | Roof layout: 4-storey S block with a plant enclosure on its W half; large flat middle roof; separate clean square roof at NE (lecture theatre); E strip; stairs down to the N |
| vo_dsai_elevations.jpg | DSAI sections. E-W section through the N part: one-storey middle block on the N grade (roof ~5.8 m), lecture theatre box with raked seating, roof ~10.6 m above grade, floor ~8 m below |
| vo_uc_schulich_2026.jpg | Neighbouring 1960s blocks: cream textured precast, vertical fins, tall narrow windows. Used as the material model for ENC |
| vo_uc_aerial_1983.jpg, vo_uc_roofing_1966.jpg | Historic context; ENC not identified with confidence |
| vo_dsai_south.jpg, vo_dsai_ext2.jpg | 2016 additions: cream box over a glazed base |

## Plans

`extract_plans.py` IoU: B1 0.855 with OSM; F01-F04 0.24-0.34 because they cover only part of
the footprint (not a placement error). The S-block outlines sit ~0.7 m W of OSM; their S edge
is y -37.2 (B1-F02) and -33.5 (F03-F04) while OSM stops at -31.8 (OSM hands that strip to the
neighbour). The model follows the plans; no offset applied.

## Massing

| Part | Outline | Heights |
|---|---|---|
| S block (B1-F04) | F02 outline z 0-12.5, F03 outline z 12.5-20.5 [plan] | B1 4.5 m, F01-F04 4.0 m [inferred]; parapet 0.8 m [inferred] |
| Plant enclosure | 14 x 13 m on the S-block W half [seen aerial] | 3 m [inferred] |
| Middle | x -21.6..8.4, y -14..27; B1 only, F01 void [plan] | roof 5.5 m + 0.6 m parapet [seen section ~5.8 m] |
| F01 room over middle | x 0.4..7.5, y 13.9..21.4 [plan] | to 8.5 m [inferred] |
| E strip | x 7.5..20.2, y -8.4..8.7, B1 + F01 [plan] | 8.5 m [inferred] |
| NE lecture theatre | x 8.4..31.8, y 8.7..37 [plan, OSM] | 10.5 m + 0.5 m parapet [seen section ~10.6 m] |

Ground falls to the north: B1 is at grade on the N and W (section, aerial stairs), at about
F01 level on the S, where the block abuts Blocks B, D and E [inferred].

## Faces

| Face | Content |
|---|---|
| S block, all faces | Beige precast with punched windows, `precast_punched_25` tinted [inferred from Blocks A/B]. E and S faces abut ENB / ENE at low level [plan context] |
| Middle, N and W faces | Same precast with windows [inferred] |
| E strip | Clear glazing (lobby) [inferred] |
| Lecture theatre | Solid cream precast, no windows [inferred] |
| Roofs | Gravel on the S block, membrane elsewhere [inferred]; plant enclosure ribbed metal [inferred] |
