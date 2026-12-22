# KNB reference pack

Kinesiology Block B, University of Calgary (part of the Dr. Roger Jackson Kinesiology Complex,
2500 University Drive NW). Built about 1986-88 with the attached Olympic Oval. Holds the gym
hall (fieldhouse with a running track), the Jack Simpson Gymnasium and, in the N wing, the
Roger Jackson Centre for Health and Wellness (sport medicine). The N wing got a vertical
expansion around 2015-16 (contractor CANA): the 4th-storey blocks at 17.7 m.

Marks: **[seen]** photo or Street View, **[lidar]** NRCan HRDEM 1 m (2020), **[sat]** Esri World
Imagery top view, **[plan]** UCalgary floor plans (`plans/`), **[osm]** OSM way/816331036,
**[inferred]** deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/816331036
(51.0781185, -114.1337018); z = 0 = LiDAR ground datum (1109.59 m asl; ground is +0.0..0.3 on
every side). `build.py` lays the plan out on the building grid: u along 29.7 deg (NE), v
along 119.7 deg (NW). Plan vs OSM IoU 0.94 on every floor.

## Sources and dates

| Source | Date | Used for |
|---|---|---|
| NRCan HRDEM LiDAR (`refs/view_only/lidar*`) | 2020 | every roof height |
| Esri World Imagery z20 (`refs/view_only/sat_z20.jpg`, overlay with the footprint) | ~2023-25 | roof layout, monitors, skylights, PV, roof colour |
| Google Street View car, Collegiate Blvd (pano HWfn1Tiv_aZJxrQSnrYL2A): `sv_n_jun2024`, `sv_n_ne`, `sv_n_sw` | Jun 2024 | N wing NW front |
| UC Geospatial photo spheres (Google Maps): `sv_nwhall`, `sv_nwhall_far` (NW lot), `sv_e_court`, `sv_ne_wing`, `sv_e_low` (E court), `sv_sw` (SW path) | Jun-Jul 2026 | hall NW face and towers, N wing NE end, 1-storey E block, SW wall (behind trees) |
| Google trekker (pano wM9jFwsaJxZ_9n0d1PNq9Q): `sv_se_2014` | May 2014 | SE section NE face |
| City aerial 0.094 m/px (`local/remodel/aerial_2026/KNB.jpg`, not committed) | Sep 2026 | roof colours, skylight shapes and grids, roof units |
| UC Geospatial sphere (SW path): `sv_hall_sw` | Jun 2026 | hall SW face, partly behind trees |
| ref1_badger_n.jpg (committable) | May 2015 | N wing during the expansion (outdated, framing guessed) |
| ref2_qyd_aerial_crop.jpg (committable) | pre-2015 | roof layout (coarse, outdated) |

Street View worked through `agent-browser` only in headed mode: headless rendered the panos
black. Photo-sphere headings are not reliable (the cmps are off by up to ~40 deg), so the
view-only cmps (`renders/view_only/`) are for eyeballing, not fitted. Commons geosearch (200 m)
found no other free photo of KNB.

## What changed on 2026-12-21

Checked against the newest photo of each face. Where this list and the older text below differ, this list is right.

- N wing NW front [seen sv_nwing_nw, Jun 2024; measured with the pano fitted to the wall ends and the 13.9 m parapet]:
  ribbons at 0.9-2.28, 5.2-6.55 and 9.73-11.12 m with a lighter smooth strip over each. F1 and F2 stand 3 m back
  behind 0.54 m round blue columns (two storeys high) from u 38.7 to 14.6, flush after that. The F2 band runs on as a box
  (u 22.1 to 14.6, z 2.9-5.35) over the entrance. The door is in the set-back wall at u 11.8-13.7, beside a curved precast wall. Brown rail.
- Penthouse on the N wing [seen sv_nwing_nw 2024; lidar]: u 29.1-38.7, v 30-49.8, to 18.3 m, dark brown horizontal ribbed
  metal with louvres. The precast stair block is u 38.7-44.5, v 45.5-51.75; the strip behind it is 16.9 m high.
- Hall NW [seen sv_hall_nw, Jul 2026; lidar, plan F01]: base wall at v 22.9 (it was 24.3), quarter-round lapped boards from 3.6 to
  9.2 m with a joint every 7 m, then a plain dark wall leaning back to the 11.7 m roof. Darker inset panels in the base.
- Towers [seen sv_hall_nw 2026; lidar]: front at v 24.6, roof 15.6 + 0.4; pale panel over a rounded glass hood with blue-grey
  frames on a low precast drum. The recessed door under the hood is not visible in any photo: not modelled.
- Hall SW [seen sv_hall_sw, Jun 2026]: panel rows over a low strip of pale framed panes (0.8-2.1 m); strip length [inferred].
- E block [seen sv_ne_wing_door, sv_ne_wing_sw, Jul 2026]: deep precast fascia over precast walls with ribbon windows and
  square precast columns (the blue columns and full-height glass were wrong). The single door is in this block, 4-5.4 m from its SE corner;
  it was drawn on the N wing NE end before.
- Skylights [seen aerial Sep 2026; lidar]: gables with white pane grids on the SE section (16.5 x 14.2 m, to 12.7 m) and the N wing
  (16.6 x 7.5 m, to 19.9 m; the older text calls this one a PV array), a stepped one on the hall, small pyramids on the four tower tops.
- Roofs [seen aerial Sep 2026]: grey-beige pavers; only the N wing is white.
- No photo from 2020 or later: SE section (2014 trekker only, no newer pano found 2026-12-21), N wing SW end (pattern carried over
  [inferred]), S lobe faces.

## Massing (u, v in m; heights m above the datum)

| Part | Plan (u, v) | Roof | Source |
|---|---|---|---|
| Gym hall | u -85..13.2, v -42..19.5 | 11.7, parapet 12.2 | [osm, lidar] |
| Hall NW face | base wall at v 24.3 to 3.6 m, dark ribbed metal curving back to v 19.5 at 11.7 | - | [seen, lidar v 21 = 8.5-9.7] |
| Roof monitors x2 | 6 m wide at u -53.5 and -18, v -40..19.5 | 14.9 | [lidar, sat] |
| NW towers x2 | 6.8 x 6.8 m at the monitor ends, out to v 26.3 | 16.0, pyramid skylight | [seen, lidar, sat] |
| Tower vestibules | half-round glazed, r 2.3 m, 3 m high | - | [plan F02 bumps, seen] |
| Link strip | u -1..13.2, v 19.5..24.4 | 9.0 | [lidar] |
| Court block (1 storey) | u -4.8..13.2, v 24.4..38.8 | 4.8 | [lidar, osm] |
| N wing (3 storeys) | F03 outline, NW face v 53.5 | 13.3 | [lidar, plan] |
| N wing 4th storey | F04 blocks: u 13.2..51.7 v 8.9..27.9; u 28.3..44 v 33..53.5 | 17.7 | [lidar, plan] |
| Raised PV array | u 32..46, v 12..19, 18.6-19.6 | - | [sat, lidar 19.4] |
| 1-storey E block | u 13.2..55.3, v -21..27.9 | 4.7 | [lidar, osm] |
| SE section (2 storeys) | u 13.2..52.2, v -57.6..-21; hip skylight u 21..37 v -46..-35 to 12.1 | 8.8 | [lidar, sat] |
| S strip / S lobe | u -7..13.2 / -72..-7, to v -57.6 / -71.7 | 4.7 / 7.9 | [lidar] |
| S lobe box | u -58..-50, v -62..-42 | 11.6 | [lidar] |

## Facades

- N wing NW front (Collegiate Blvd) [seen 2024]: ground storey glazed ~1.8 m behind the face
  under the floors above, slim round blue steel columns; beige precast with ribbon windows at
  5.2-6.7 m and 10.6-12.1 m; a tall solid band between them carries the centre's name and crest
  (drawn, with "Sport Medicine Centre" on the wall and the curved wall below; the motto ribbon stays blank). Blank precast stair block at the NE end (u 38-44) [seen].
- N wing NE end [seen 2026]: same ribbon storeys, 4 storeys on the 17.7 m block; ground storey
  ribbons at 1.0-3.6 m [inferred height].
- 4th-storey blocks: ribbon at 15.0-16.5 m [inferred: matches the storey rhythm; the 2016
  levels look like the 1980s precast in Street View].
- Gym hall NW [seen sv 2026]: light grey blank precast base (NO doors, steps or canopy; a few darker
  recessed panels left out), dark horizontally ribbed metal curving back to the roof, cream precast
  towers at the monitor ends with a blue-steel framed glazed half-round vestibule bump. Pilasters
  every 9 m [inferred] (the photo shows vertical panel joints).
- Hall SW and SE faces: blank light precast [seen, SW only, behind trees]; pilasters every 9 m
  [inferred].
- 1-storey E block and court block [seen 2026]: deep precast fascia over recessed dark glazing
  and round columns.
- SE section NE face [seen 2014]: two ribbon storeys in light precast, aggregate plinth. Same
  treatment on its NW face and on the S lobe SW face [inferred].
- Shared with KNA (KNB SE faces at v -57.6 for u -7..30 and v -71.7): plain walls. The link
  `STR_LINK_KNB` (separate model) meets the SE section NE face at v -21..-37.

## Entrances (build.py D_* constants; OSM nodes via osm_doors.py)

| Door | Where | Look | Source |
|---|---|---|---|
| Hall NW (old ent_hall24/38/60) | removed | no doors on the base wall | [seen sv_hall_nw Jul 2026] |
| N wing NW front (Sport Medicine Centre), uv edge 10 at s 19-21 | recessed 1.8 m under the overhang | dark glazed pair, 0.9 m leaves, dark frame, transom, flush; opener post on the right; no steps | [seen sv_nwing_door Jun 2024]; position along the front, leaf count, transom [inferred]; handrail, bollard lamp, bin not modelled |
| Door 376, SE section NE face, uv edge 1 at s 26.2-28.4 | OSM node (66.2, 2.9) | recessed 0.3 m bronze glazed pair, 1.0 m leaves, flush, no canopy | [seen sv_se_door376 May 2014]; position [osm]; lower half-pane split not modelled |
| E-block court, uv edge 1 of the 1-storey ring at s 2.5-5.5 | OSM node (61.3, 10.7) | glazed pair + sidelights + dark transom in the recessed glazing under the fascia, flush | [seen sv_ne_wing_sw Jul 2026]; exact bay position [inferred] |
| N wing NE end, F03 edge 1 at s 1.5-3.1 | recessed 1.8 m, ground storey | single dark glazed leaf near the first column, flush | [seen sv_ne_wing_door Jul 2026]; the grey solid panel beside it not modelled |

Not photographed, so not modelled: OSM service trapdoor (71.9, -31.1) and the far S/SW nodes
(-19,-111), (-84,-70), (-68,-97), (54.7,-72.5) [osm only].

Wall colours (sv 2024/2026): N wing cream/beige, hall grey, SE section warmer grey-brown precast
with aggregate plinth [seen sv_se 2014]. Window rhythm of the 2-storey and N wing faces unchanged.
Street View cmps (`renders/view_only/`, gitignored) are off in heading (photo-sphere pano position and
heading unreliable), so they are eyeballed only.

## Known gaps

- The NW front's curved sport-medicine wall bay, handrail, signage, bike racks: not modelled.
- Monitor side walls are plain precast [inferred]: clerestory glazing could exist.
- Roof units on the hall and N wing are approximate in size [sat].
- Storey heights inside the hall/SE blocks are [inferred] from the roof levels.

## Entrances

No OSM entrance node lies on the KNB footprint: the two nodes on Collegiate Blvd at the SE section NE face
(61.3, 10.7) and (66.2, 2.9), wheelchair=limited, addr 376, sit 6.5 m off it on `STR_LINK_KNB`. The three
gym hall NW doors (u -24, -38, -60 on the base wall) were hand-made punched openings; they are now
`ak.entrance` glazed pairs with transom, recess 0.3. Door presence [seen sv_nwhall 2026]; positions and
leaf layout [inferred]. The N wing sport-medicine entrance box and any N/E wing doors: not seen, not modelled.
Cameras `ent_hall24`, `ent_hall38`, `ent_hall60`.
