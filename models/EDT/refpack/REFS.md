# EDT reference pack

Education Tower, University of Calgary, building 19 (Werklund School of Education). 1960s
precast tower; interior restacked 2016 (GROUP2), exterior unchanged as of the 2026 Street View.
Joined to the Education Classroom Block (EDC) on the SW by a glazed link (all of it modelled here) and to
Scurfield Hall on the NE by the level-2 skybridge `models/BR_EDT_SH` (not modelled here).

Marks: **[seen]** visible in a photo, **[lidar]** NRCan HRDEM 2020 DSM, **[sat]** Esri aerial,
**[plan]** UCalgary floor plans, **[inferred]** deduced. (vo) = view-only source.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973049
(51.0770662, -114.126119). z = 0 = ground floor (01), ~0.1 m above the LiDAR datum.
Tower axes: long axis 29.8 deg W of N; u along it (NW +), v across (NE +), centre (4.0, -2.2).

## Sources and dates

| Source | Date | Shows |
|---|---|---|
| ../refs/ref1_aerial_qyd.jpg (CC BY 2.5) | ~2006, winter | SW + SE faces, roof, penthouse from the SSW |
| Street View sv_se (vo), UC Geospatial photo sphere | Jul 2026 | SE face square-on, wing SE face, plaza |
| Street View sv_ne (vo), UC Geospatial | Jun 2026 | NE face, skybridge, ground floor under it |
| Street View sv_w / sv_w150 (vo), UC Geospatial | Jun 2026 | SW face above the wing, wing NW face, terrace |
| Street View sv_nw (vo), ../../EDC/refs/view_only/sv_N.png (vo) | Jun / Jul 2026 | link NW front, portal, tower W corner |
| ../../EDC/refs/view_only/sv_link_E.png (vo) | Jul 2026 | link SE front, slat screen, tower S corner |
| ../../BR_EDT_SH/refs/view_only/sv_b2.jpg (vo) | May 2023 | annex NW door, tower N corner, pier grooves |
| ../refs/view_only/vo_city_aerial_2026.jpg (vo) | Sep 2026 | City of Calgary aerial 0.094 m/px: roofs, pipe loop, hatch |
| Esri World Imagery (vo) | recent | roof, penthouse, NE/SE faces (leaning) |
| NRCan HRDEM 1 m LiDAR (vo) | 2020 | all heights |
| Floor plans `data/EDT.json` | current | footprint, storeys, perimeter offices on all 4 faces |

## Massing

| Part | Value | Mark |
|---|---|---|
| Tower | 31.6 x 22.8 m, F01-F14 | [plan] |
| Ground storey | 4.25 m (= BR_EDT_SH deck) | [inferred] |
| Upper storeys | 13 x 3.49 m, roof 49.6 | [lidar 49.7] |
| Parapet top | 50.45 | [inferred] |
| Penthouse, roofed NW part | u -1.5..10.8, v -5.6..6.0, roof 57.7 | [lidar 57.7-58.0, sat] |
| Penthouse step SE of it | u -5..-1.5, roof 54.6 | [lidar 55-56 ramp; shape inferred] |
| Screened yard | u -11.3..-5, screens to 54.0, open top, units inside | [lidar 53-54, sat] |
| Link to EDC | u 0.9-10.1, v -27.3 to -11.4 (EDC wall to tower); roof slab 12.05-12.5 | [lidar 12.5-12.6][osm][seen sv_N, sv_link_E, fitted within 0.3 m] |
| NE annex under skybridge | u -1.1..9.4, v to 14.3; roof slab 3.35-3.95 | [plan][seen sv_ne]; height [inferred] |

The old model's penthouse top (53.6 m, City 3D point) was the yard screens; LiDAR puts the
roofed part 4 m higher. ref1 (~2006) shows a lower-looking penthouse; LiDAR (2020) trusted.

## Facades (all four faces alike) [seen SE, NE, SW, NW 2023-2026]

Rebuilt 2026-12-21; the round before had single 0.25 m fins 0.32 m deep, 0.9 m windows and a flat wall.

- Every 3.0 m a pair of flat precast piers (0.3 m each, 0.16 m proud) with a 0.14 m groove between them [seen sv_ne Jun
  2026, sv_b2 May 2023]. Depth [inferred].
- Two window columns per bay, 0.7 m wide, 0.77 m apart: full-height slots with a spandrel panel between the windows, flush
  under the sill and 0.1 m back at its foot [seen sv_link_E Jul 2026, sv_ne; lean inferred]. Windows 1.48 m high on F02-F14,
  taller ground windows; dark frame.
- Long faces 10 bays, short faces 5 bays with 3.9 m blank ends [seen]. Corner pier, groove, then a flat step 0.85 m wide
  [seen sv_link_E, sv_b2]; one panel joint per storey on the blank ends [seen sv_nw]; foot splayed over 0.35 m [seen sv_b2].
- No windows behind the link, the annex or the skybridge; piers start above them.

## Link to EDC [seen sv_N, sv_link_E Jul 2026, sv_nw Jun 2026]

- Upper glass 4.65-12.05: 18 bays of 0.88 m, bronze fins 0.2 m proud, 3 pane rows (the audit said 4; both photos show 3),
  cream beam 3.65-4.65, thin white slab edge with an overhang (0.45 m [inferred]).
- NW ground: dark glazing, 3 lights each side of a brown-tile portal 5.3 m wide and 1.2 m proud; 4 brass leaves in 3.8 m, a
  clear transom, a 0.18 m cream slab.
- SE ground: dark glass 0.3 m back, a light-framed door pair at each end, and 1 m in front a screen of vertical slats
  (9.5 x 3.5-3.9 m, 5.5 cm slats every 10 cm) on concrete blocks, with the word EDUCATION in red (cell letters).
- "Werklund School of Education" in white with its red mark on the dark panel over the plaza door next to the tower
  [seen SV Jul 2026], and in dark letters across both end faces of the annex slab [seen May 2023 NW, Jun 2026 SE].
- models/EDC still draws its own brick half of the link in the same place (`link_face`, `link_side`): remove it there.

## Annex [seen sv_ne, sv_face_e Jun 2026, sv_b2 May 2023]

- Cream road wall with 5 slots, a proud plate 0.45 m thick at each end, 0.3 m off the ground.
- A door in both ends, 1.2 m back under the roof slab: brass pair next to the road wall, dark side light next to the tower.

## Roof [City aerial Sep 2026, lidar]

Tan-grey tower and link roofs, a pipe loop 2.6 m inside the parapet, lighter penthouse roof with one hatch, open yard with
units ([inferred] size). Penthouse walls light metal, louvre bands on the long walls [inferred].

## Cameras

ref1: fitted from 5 points, slid to 1.5 km by `closer()`. Street View cameras via `ak.sv_cam`, fitted 2026-12-21 to tower
corners and door jambs (residual under 1 degree). `vo_top`: straight down from 700 m for the roof check.

## Entrances (ak.entrance)

| OSM node (model frame) | Door | Mark |
|---|---|---|
| (-18.0, -3.1) wheelchair yes | NW portal, 4 brass leaves | [osm][seen sv_N, sv_nw] |
| (-18.3, -13.8) limited | plaza, left pair, light frame. Until 2026-12 it was modelled on the wing's SW wall | [osm][seen sv_link_E] |
| (-8.8, -8.6) limited | plaza, right pair, light frame | [osm][seen sv_link_E] |
| (15.5, 3.4) | annex SE end, brass pair + side light | [osm][seen sv_face_e] |
| (10.1, 12.8) | annex NW end, brass pair + side light. It was on the NE wall, where photos show only slots | [osm][seen sv_b2 May 2023] |
