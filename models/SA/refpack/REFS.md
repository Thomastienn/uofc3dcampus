# SA reference pack

Science A, University of Calgary (opened 1960 as the Science and Engineering Building; now
Chemistry). 731 Campus Place NW. One of the two oldest buildings on campus. Exterior restoration
2025-26 (Lemay Architecture, RJC Engineers, DIALOG; CANA Construction): original precast panels
restored and reused, wooden windows replaced (all installed Oct 2025), masonry work Nov 2025,
completion planned Sept 2026. The massing did not change; the model follows the restored look.

Marks: **[seen]** = visible in a listed photo or Street View, **[lidar]** = NRCan HRDEM 2020,
**[sat]** = Esri World Imagery, **[plan]** = `plans/`, **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973045
(51.079107, -114.1280777). z = 0 is the storey 01 floor = SE grade at the main entrance
(LiDAR datum 1105.85 m + 3.6 m). `build.py` also uses a building frame: u from the S corner
along the long axis (bearing ~60), v across towards the NW.

## Sources and dates

| Source | Date | Faces | Notes |
|---|---|---|---|
| Google Street View, UC Geospatial panos (view only) | Jun-Jul 2026 | SE face (3 views), SE entrance, SW end | Restoration nearly done: fencing, panels on the ground at the SW end |
| `../refs/ref1_jgcab_ms.jpg` (CC BY-SA, Commons) | pre-2025 | NW face, roof | Old windows; massing, block, greenhouse ranges still valid |
| UCalgary restoration rendering (view only) | Mar 2025 | SE face | Planned look; Street View 2026 shows grey (not green) spandrels |
| City of Calgary aerial, `view_only/aerial_2026.jpg` (view only) | 16-18 Sep 2026 | roof | Whole roof at 0.094 m/px; replaces the undated Esri image |
| NRCan HRDEM 1 m LiDAR | 2020 | heights | Main roof 8.9, ranges, block, tiers |

Street View worked for the SE face and SW end. NW face (parking) and NE end: only indoor or
unrelated panos (tried again 2026-12-21), so they use the SE system [inferred].

## Changes of 2026-12-21 (remodel)

| What | From photo (date) |
|---|---|
| Main entrance: open porch 3.7 x 2.4 m under a white slab, two round ceiling lights, beige walls, two door pairs with dark panes and transoms, instead of a black flush door | sv_main3, sv_main2 (Jul 2026), sv_main (May 2026) |
| Mosaic: 11 narrow columns, 5 rows, colours read tile by tile | sv_main3 (Jul 2026), sv_main, sv_sw |
| Window columns: pale post from ground to eave, two units with one opening sash, sills; sill/head 0.7/3.0 and 5.2/7.4 | sv_main2 (Jul 2026) |
| Smooth white wall with large panel joints instead of small ashlar; grey-green spandrels at 0.81 of the wall | sv_sw, sv_main2 (Jul 2026) |
| Cream soffit rising to a thin dark fascia | sv_main2, sv_sw (Jul 2026) |
| Bay grid 3.2 m + 4.9 m x i over both long faces | sv_sw, plan notches, ref1 (all 12 visible NW bays line up) |
| Roof: gravel colour, metal monitor, half-shaded 2nd range, glass link and lean-to, duct, penthouse, plant with pale ribbed roofs, 18 units | aerial_2026 (Sep 2026), heights LiDAR |

## Massing

| Part | Extent (u, v) | Heights (z) | Mark |
|---|---|---|---|
| Main block | OSM corners, 100 x 45 m | walls -4.1..8.5, soffit rises to 8.7, eave top 8.9 | [lidar], footprint [plan IoU 0.92] |
| Ground | SE/SW/S grade 0; NW (parking) and N grade -3.6; NE end slopes | | [lidar] |
| NE 3rd-storey block | u 74.4-89.1, v 13.2-44.0 | roof 12.5, parapet 12.9 | [plan, lidar] |
| Glass lean-to at its S end | u 74.4-89.1, v 8.7-13.2 | 10.0 rising to 12.2 | [aerial, lidar] |
| Penthouse | u 83.2-88.2, v 26-29.6 | 15.3 | [aerial, lidar, seen ref1] |
| Metal duct, L-shaped | u 74.8-94.4, v 22.8-25.2 and u 74.8-77.2 up to v 30.5 | 13.2-15.5 | [aerial, lidar] |
| NE plant, pale ribbed roofs | u 89.4-97.4, v 6-22.7; deck to u 98.6 | 13.8; deck 11.3 | [aerial, lidar]; louvres [inferred] |
| NW greenhouse range (310A-D) | u 35.4-74.3, v 35.5-43.8 | eave 11.4, ridge 13.8 | [plan, lidar, seen ref1] |
| 2nd greenhouse range | u 30.5-67, v 18.5-28.5 | eave 11.2, ridge 13.9; shade panels from u 48.5 | [lidar, aerial, seen ref1] |
| Glass link between the ranges | u 44-45.6 | 11.4 | [aerial, plan]; height [inferred] |
| Opaque link to the block | u 67-74.3 | 12.0 | [lidar] |
| Monitor across the SW wing | u 14.4-19.4, v 10.4-33.7 | ridge 11.35, grey metal to the SW | [aerial, lidar]; dark NE side as glass [inferred] |
| Rooftop units | 18 boxes, 3 fan and pipe boxes | 0.6-1.7 m | [aerial]; heights [inferred] |

## Facades

- **SE face** [seen SV 2026]: 20 bays at 4.9 m, columns 2.35 m wide, bottom up: grey-green panel (0-0.7), window
  (0.7-3.0), panel (3.0-5.2), window (5.2-7.4), panel to the eave. Porch and mosaic in bay 2, a 2 x 6 pane stair
  window in bay 3. The face steps out 0.5 m at u 74.4. Bays 15-19 [inferred: hidden by trees and the arch].
- **SW end** [seen SV 2026, through trees]: blank for ~12 m from the S corner, then 4 bays of 3.6 m [count and width approximate].
- **NW face**: same grid; bays 7-18 [seen ref1, before the restoration], bay 19 blank [seen ref1], bays 0-6 [inferred].
  Basement windows [inferred from the grade].
- **NE end**: same column system [inferred].
- **NE block**: blank NW face [seen ref1]; punched windows on NE and SW [inferred].

## Known gaps

- NW, NE and SW faces after the restoration: no usable 2026 view.
- The plan shows a third notch on the NW face at u 11-16 (floor 01). No photo, so it is not modelled.
- The aerial shows a white strip about 1 m wide on the eave along the SW end and next to it (stops at u 30 on the SE
  face): roofing work in progress in Sep 2026, left out.
- The front edge of the canopy is modelled straight; no signage.

## Entrances

Built with `ak.entrance`; cameras `ent_main`, `ent_SE2`.

| Entrance | Node | Position | Look |
|---|---|---|---|
| Main, SE face, bay 2 | (-28.7, -34.5) entrance=yes door=double level 0 | [osm], inside the porch u 11.15-14.85 | Porch, slab out 1.5 m, two pairs of grey leaves with two dark panes each, dark transoms [seen sv_main, sv_main3]; lower pane height [inferred, fence] |
| 2nd, SE face, bay 16 | (30.6, -1.4) entrance=yes door=double level 0 | [osm]; plan notch u 79.7-83.9, same size as the main porch | Copied from the main porch, window above instead of the mosaic [inferred] |

Not modelled: node (51.3, 8.6) entrance=yes level 1 (4.4 m off the NE end, probably a link or stair), and nodes (-66.2, 8.2)
wheelchair=yes and (-59.7, 21.1) wheelchair=limited, 10 and 18 m off the SW end (other buildings).
