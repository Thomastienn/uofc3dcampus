# ENE reference pack

Engineering Block E, Schulich School of Engineering, University of Calgary. Opened 1964, the first
block of the engineering complex; precast concrete with vertical piers. West wing of the complex:
END (Block D) abuts its north end, ENG (Block G, 2016) stands against its east side, ENF (Block F)
abuts its south end. The 2-storey glass link from ENG lands on the north edge of the south part
(x 8.9..15.7, y -14.8) and is modelled on ENG's side.

Marks: **[seen]** in a listed photo (ref = committable, vo = view-only), **[plan]** from plans
(none usable here), **[inferred]** deduced, not seen.
Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493221
(51.0800603, -114.1325642). z 0 = floor 1.

## Photos

| File | Licence | Viewpoint | Shows |
|---|---|---|---|
| ../refs/ref1_kv_sw.jpg | CC BY-SA 4.0 | parking lot W of the south block, ~75 m | W faces of the north block (3 storeys, vertical piers, punched windows) and the taller south block (cream panels, Schulich logo, loading door) |
| vo_esri_aerial_ene.jpg | view only | aerial, off-nadir (roofs lean ~4 m E for the 3-storey parts) | footprint, sawtooth W face (3 prows) and zigzag E edge, flat roofs, roof step at y -40.5, rooftop units, ENG shadow on the roof |
| vo_uc_schulich_2026.jpg | view only | SE, ground | E face of the south block (logo, recessed slot) and of the 3-storey north block, ENG behind |
| vo_dsai_south.jpg | view only | SSE, dusk | E face of the north block: 3 storeys of piers and windows, cream stair wall, glass link to ENG |

Coverage: W face 1 committable (south block, north block) + aerial; E face 2 view-only;
sawtooth W faces: aerial only; N and S faces none (they abut END and ENF); roof: aerial only.

## Plans

`python3 -I models/_tools/extract_plans.py ENE`: all four floors (B1, 1, 2, 3) are absent from
`data/layout.json` and the ENE.json pages contain only the page frame, so the OSM ring is the only
footprint. No plan/OSM IoU is available; the Esri aerial matches the OSM ring (see
renders/view_only/cmp_vo_esri_top.jpg). No offset applied.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM ring, split at y -40.5 into a low part (sawtooth wing + north block) and the south block | [seen] aerial roof step |
| Low part | 3 storeys x 3.9 m, roof 11.7, parapet 0.6 (top 12.3) | storeys [seen] ref1, vo_dsai_south; height [inferred] from photo ratios vs the 10 m ENG link |
| Sawtooth wing | 3 W-pointing prows (OSM), same height as the north block | [seen] aerial; elevation [inferred] |
| South block | x -7.7..19.35, y -40.5..-58.8, roof 15.0 + 0.6 parapet | [seen] ref1, vo_uc; height from the ref1 camera fit (14.1), the junction ratio in vo_uc (1.35 x the 3-storey part, 16.6) and the loading door (14.5-17.8); the aerial lean suggests taller, not adopted |
| Rooftop units | 6 x 2.5 x 1.5 m near the S end of the north block | [seen] aerial; size [inferred] |
| Basement B1 | not exposed | [inferred]; city data shows ground falling ~6 m to the N across the complex, not visible at ENE in photos |

## Materials

| Face | Tile | Mark |
|---|---|---|
| Low part, all faces | precast_punched_40 tinted (0.86, 0.82, 0.75), cream_precast parapet band | [seen] W (ref1), E (vo); sawtooth faces [inferred] |
| South block | cream_precast tinted (0.88, 0.83, 0.76), no windows | [seen] W, E mostly blank panels; the few window columns are omitted |
| Roofs | roof_membrane, grey_mid cap, concrete parapet inner face | [seen] aerial |
| N, S faces | same tiles | [inferred], hidden by END and ENF |

## ref1 camera

mk.fit_camera degenerates (all usable points on the x = -7.7 plane). A small LM fit with the
camera height fixed at 1.6 m and no roll gave loc (-80.4, -44.7, 1.6), target (-19.5, -36.3, 10.2),
50.9 mm, rms 12.6 px for a 14.1 m south block. Points (xyz -> px at 768 x 576): south block SW top
(-7.73, -58.84, 14.1) -> (760, 255); same at ground -> (760, 450); south block NW top
(-7.6, -40.5, 14.1) -> (457, 263); north block NW top (-7.7, -14.9, 12.3) -> (107, 285).
