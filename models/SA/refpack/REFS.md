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
| Esri World Imagery z20 (view only) | undated, pre-2025 | roof | Off-nadir lean; positions taken from LiDAR instead |
| NRCan HRDEM 1 m LiDAR | 2020 | heights | Main roof 8.9, ranges, block, tiers |

Street View worked for the SE face and SW end. NW face (parking) and NE end: only indoor or
unrelated panos, so they use the SE system [inferred].

## Massing

| Part | Extent | Heights (z) | Mark |
|---|---|---|---|
| Main block | OSM ring, 100 x 45 m | walls -3.6..8.5, eave top 8.9 | [lidar], footprint [plan IoU 0.92] |
| Ground | SE/SW/S grade 0; NW (parking) and N grade -3.6; NE end slopes | | [lidar] |
| Eave | 0.9 m overhang, dark fascia 8.5-8.9, white soffit | | [seen SV] |
| NE 3rd-storey block | u 74.4-89.1, v 8.8-44.0 | roof 12.5, parapet 13.0 | [plan, lidar] |
| Mechanical tier on the block | u 75-88.6, v 21-33.5 | 14.6 | [lidar; louvres seen ref1] |
| Penthouse | u 82-88.2, v 23-29 | 15.5 | [lidar] |
| NE mechanical box | u 89.2-97, v 6-24.5 | 13.9 | [lidar, sat pale box] |
| NW greenhouse range (310A-D) | u 35.4-74.3, v 35.5-43.8 | eave 11.4, ridge 13.3 | [plan, lidar, seen ref1] |
| 2nd greenhouse range | u 30.5-67, v 18.5-28.5 | eave 11.2, ridge 13.8; darker shade panels | [lidar, sat, seen ref1] |
| Opaque link to the block | u 67-74.3 | 12.2 | [lidar] |
| Sloped skylight across the SW wing | u 15.9-18.3, v 10.4-33.7 | curb 9.5, ridge 10.5 | [sat, lidar] |
| Rooftop units | 14 boxes | 1.0-1.6 m | [sat; positions approximate] |

## Facades

- **SE face** [seen SV 2026]: white restored precast panels; recessed bay columns ~2.3 m wide at a
  4.75 m pitch. Each column, bottom up: grey panel (0-0.9), window (0.9-3.4), grey spandrel
  (3.4-5.4), window (5.4-7.6), grey band under the eave. Windows: two lights, white frames, low
  transom [seen sv Jun 2026]. Main entrance in the 3rd bay from the S corner: glass doors, white canopy, coloured
  glass mosaic over the upper storey [seen SV, rendering]. Second door at the SE jog near the NE
  block [plan notch; door inferred].
- **SW end** [seen SV 2026, through trees]: blank white panels for ~12 m from the S corner, then
  wider window bays (3.6 m columns, 4 bays) [bay count and width approximate].
- **NW face**: same column system [seen ref1, pre-restoration]; basement row of windows below
  storey 01 because grade is 3.6 m lower [lidar; windows inferred].
- **NE end**: same column system [inferred].
- **NE block**: blank NW face [seen ref1]; punched windows on the other faces [inferred].

## Known gaps

- Exact SW-end bay layout, NE end and NW face after restoration (no 2026 views).
- Basement windows on the NW face are inferred from the grade, not seen.
- NE block roof is simplified (the white U-shaped duct and small boxes on the satellite are left out).
- The mosaic colours are approximate; no signage modelled.

## Entrances

Built with `ak.entrance`; cameras `ent_main`, `ent_SE2`.

| Entrance | Node | Position | Look |
|---|---|---|---|
| Main, SE face, 3rd bay from the S corner | (-28.7, -34.5) entrance=yes door=double level 0 | [osm]; on the 4.2 m wall | Dark-framed glass pair, sidelights, transom, recess 0.2 [leaf count inferred: 2 assumed]; white canopy 2.2 m [seen sv Jun 2026; front edge soft-curved, modelled flat]; mosaic above: lower 2 rows of 4 red/yellow/pink/orange squares, upper 8 narrow clear strips with sparse coloured cells [seen sv Jun 2026]; tall 2-column glazed strip (6 panes) right of the door on the next wall [seen sv Jun 2026]; steps none [seen, fence hides] |
| 2nd, SE face | (30.6, -1.4) entrance=yes door=double level 0 | [osm]; moved here from the former plan-notch guess (wall at u 20.4) | Glass pair, small white canopy [inferred]; existence per OSM only, not identifiable in sv_se2b [seen: nothing] |

Not modelled: node (51.3, 8.6) entrance=yes level 1 (4.4 m off the NE end, probably a link or stair), and nodes (-66.2, 8.2)
wheelchair=yes and (-59.7, 21.1) wheelchair=limited, 10 and 18 m off the SW end (other buildings).

## Photo check (Street View Jun 2026, view-only)

Seen: white panels, light grey spandrels, white window frames, clear/grey glass, dark curved eave, window-pair rhythm on the SE face, entrance bay. Still [inferred]: door leaf count, canopy lights, SE2 door look, west/east doors (no photo), SW-end bay layout. Cmp: `renders/view_only/cmp_main.jpg` (not committed).
