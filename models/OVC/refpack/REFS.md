# OVC reference pack

Olympic Volunteer Centre (OVC), University of Calgary, 1833 Crowchild Trail NW. Built for the
1988 Winter Olympics at the north end of McMahon Stadium. Two storeys: offices on F01, a tall
hall/lounge on F02 (Red & White Club, renovated as "Stamps House") looking onto the field.

Marks: **[seen]** = visible in a listed photo or screenshot. **[plan]** = read from `plans/`.
**[lidar]** = NRCan HRDEM 1 m (2020), `refs/view_only/lidar_heights.txt`. **[inferred]** = not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4987383
(51.0712608, -114.1221265). z = 0 is F01 = parking and field grade (LiDAR datum 1095.0 m asl).
`build.py` works in a local frame (u along the SE face from the S corner, o out toward the field).

## Sources (newest first)

| File | Date | View | Shows |
|---|---|---|---|
| ../refs/view_only/sv_nw.png | Jun 2024 | Street View, NW parking lot | NW face, centre bay |
| ../refs/view_only/sv_w.png | Jun 2024 | Street View, W | W corner, SW face, berm |
| ../refs/view_only/sv_ne.png | Jun 2023 | Street View, NE road | NE face |
| ../refs/view_only/sv_se_sphere.png | Oct 2022 | photo sphere on the field | SE face, canopy, NE drum |
| ../refs/ref1_roof_soloviev.jpg (CC BY 4.0) | undated (TELUS canopy era) | near-nadir drone | roof, mech box, canopy, decks |
| ../refs/view_only/vo_uc_aerial.jpg | older ("ROGERS" canopy) | oblique aerial from the S | SE face massing |

Street View: Google car panos render black headless; headed agent-browser worked. No 2025-26
imagery found; nothing suggests exterior changes since 2022-24 (the F02 renovation was interior).

## Massing

| Part | Plan | Heights | Mark |
|---|---|---|---|
| Main box | OSM corners N (8.5, 44.7), W (-39.9, 21.8), S (-25.9, -8.9), E (23.0, 14.4); 53.5 x 33.5 m | 2 storeys, F02 at 4.4 | [seen, plan] |
| Roof | monoslope, rises to the SE | 8.5 at the NW edge to 10.4 at the SE edge; parapet +0.4 (NW top 8.9) | [lidar] |
| Mech box | u 12.2-42.5, o -30.6 to -22.9 (NW half of the roof) | top 10.6, four fan units | [seen ref1, lidar] |
| SE strip | u 6.6-47.3, o 0-8.1 | F01 to 4.4, F02 hall to 10.0 | [lidar, plan, seen] |
| Canopy | u 5.5-50.5, o 0-8.7, curved white sign band | roof edge 10.8, crest 12.3 at o 6, foot 10.0 | [lidar, seen] |
| End blocks | OSM wedges (rounded), u 0-6.6 and 47.3-54.1, out to o 16 | deck 7.3, rail 8.1 | [lidar, seen ref1, plan stairs] |

Ground: flat at 0 on the NW (parking) and SE (field) sides [lidar]. The stadium berms rise to
6-7 m around both end blocks and along the SE half of the SW face [lidar, seen sv_w]; the model
keeps walls down to z 0 there (viewer ground is flat).

## Faces

- NW (parking) [seen sv_nw]: light grey metal panels; low plinth; continuous dark ground-floor
  ribbon glazing 0.6-2.7 m with red frames; red stripes at 2.7 and 4.5-4.7; red band under a
  light coping lip at the top. Centre bay (~6 m, mid-face) between two pilasters, extra red stripe
  at 6.4 and a sign panel (modelled blank). Red louvre panel on F02 near the W corner [seen sv_w].
  W-corner entrance glazing [seen sv_w; recess depth inferred, not modelled].
- SW [seen sv_w]: corner double door, four tall F01 windows, two narrow F02 windows, red stripe
  at F02 on the NW half, sign panel (blank). SE half buried in the berm [seen].
- NE [seen sv_ne]: two F02 windows, two service doors and a low grille near the N end, red stripe
  at F02. Exact window positions read from an oblique view [inferred +-1 m].
- SE (field) [seen sv_se_sphere, vo_uc_aerial]: white curved canopy band; dark F02 glazing behind a
  balcony with a silver railing at 4.4; F01 dark glazing under a balcony-edge band; cream rounded
  end blocks with vertical slot windows. F01 SE wall, F02 glass set-back (o 6) and mullion rhythm
  [inferred: hidden by the end-zone fence/shadow].
- Roof [seen ref1]: pale blue-grey membrane, red coping all round, white-topped mech box.

## Known gaps

- Canopy sign text, Olympic logos and banners omitted (signage rule).
- Roof pipes, small units, hatch not modelled.
- Berm/terrain not modelled; end blocks and the SW face show full height above flat ground.

## Entrances (modelled with `ak.entrance`)

No OSM entrance node within 100 m of the footprint (data/osm_paths.json), and the Street View screenshots are not on disk any more, so
positions are the ones read from them earlier ([seen sv_w, sv_ne], see Faces) and every look is [inferred].

| Entrance | Where | Look | Mark |
|---|---|---|---|
| W corner, NW face | NW face, last 3.3-0.7 m before the W corner | 2 glazed leaves, transom, 0.3 m recess, red frames | position [seen sv_w]; look [inferred] |
| W corner, SW face | SW face u 0.8-3.2 | 2 glazed leaves, transom, 0.3 m recess, red frames | position [seen sv_w]; look [inferred] |
| NE service x2 | NE face u 26.9-28.6 and 29.1-30.8 | 1 solid leaf each, 0.12 m recess | position [seen sv_ne, +-1 m]; look [inferred] |

Not found: a public door on the SE (field) face; F01 there is dark glazing under the balcony edge, doors hidden by the end-zone fence.
Cameras `ent_NW`, `ent_SW`, `ent_NE`; before/after `renders/ent_NW_before_after.jpg` (flush glazed opening | `ak.entrance`).
