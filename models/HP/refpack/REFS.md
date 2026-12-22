# HP reference pack

Heating Plant (Central Heating and Cooling Plant), University of Calgary, 3550 24 Avenue NW,
campus building 9. Built 1966, expanded about 1970-73. Cogeneration addition, office addition
and new exterior cladding about 2010-11 (Stantec, "University of Calgary cogeneration system and
energy infrastructure improvements").

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from `plans/`. **[inferred]** =
deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/271935039
(51.0749986, -114.1387062), z = 0 at grade (floor 01) = LiDAR datum (10th pct ground, 1107.05 m asl) + 0.15 m, the door floors.

## Photos

All sources, authors and licences are in `../refs/SOURCES.md`.

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/ref1_kv_e.jpg | CC BY-SA 4.0 | S hall SE corner and E face, from the E access road, ~45 m | Concrete base (~4 m) under a slightly overhanging upper part; dark-green band, light grey horizontal metal panels, dark-green top band; NE stair beyond |
| view_only/hero768.jpg (same image as the older vo_hero768.jpg; refetched from the UCalgary page, 180117_Heating-Cooling-Plant-004.jpg) | all rights reserved | Tall hall E face, from the NE, close, raking view S | Green panel base on the 5.4 m bump with a red man door; long E wall with red base, big red double door and a red man door; grey vertical louvre band to just under the roof; thin green cap. Office strip (2 storeys, green panels, strip windows, black entrance canopy) beyond, set back W |
| view_only/kv_24893513, kv_30416206.jpg | CC BY-SA 4.0 (kept local) | S hall E face and NE stair, from the E | Same banding as ref1; steel stair at the S hall's N end |
| view_only/vo_cogen_views.jpg | all rights reserved | 2008 renderings from SW, SE, N | Dark box with a tall free-standing stack at the W side |
| view_only/vo_esri_sat*.jpg | Esri terms | Roof | Flat white membrane roofs, block joints, rooftop units, stack disc at the NW |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| E | 1 (ref1, S hall only) | 4 (hero, 3 KartaView) + 8 Street View shots (SHOTS.md, view only, Jul-Aug 2026) |
| S | 0 | 2 Street View (sv_SE_stairs_red, sv_SW_W, Jul 2026) |
| W | 0 | 1 Street View (sv_W_face, Aug 2026) |
| N | 0 | 1 (rendering, far) + 1 Street View |
| Roof | 0 | 2 (Esri) + LiDAR [lidar] |

## Plans (`plans/`)

Source `data/HP.json` (UCalgary wayfinding plans). Floor 01 matches OSM: plan footprint IoU
0.942, plan centroid (+0.33, -0.14) m from the OSM one, so no correction was needed.

| Level | Area m2 | Outline [plan] | z (m) |
|---|---|---|---|
| B1 | 1684 | Under the middle and S blocks only (x -18..13, y -37..17) | -4 to 0 |
| 01 | 2918 | Whole OSM footprint | 0 |
| 02 | 1092 | Office strip, a mezzanine band along y ~ -6..16 and the S hall E side; the N hall and most of the S hall are open to below (double-height plant rooms) | ~4 |

The City of Calgary 3D building (struct 1401348) covers the whole footprint; its polygon sits
about 4 m E of the OSM ring (not corrected; plans agree with OSM).

## Heights [lidar] (NRCan HRDEM 1 m, 2020; `lidar_heights.py HP`, output in refs/view_only/)

Datum 1107.05 m asl; ground by side +0.0..+0.5 m. Roof levels (DSM peaks): **9.7 m** (1322 m2) and **13.5 m** (538 m2).
The old build's guesses (middle 11.5, link 7.6, annex 4.5, S hall 9.0) are replaced: M, C, E strip, annex
and S hall all read 9.5-9.8 m. Model: tall roof top 13.35 (coping), low roofs 9.55, both minus the 0.15 m
datum-to-floor offset, parapets 0.6 / 0.5 m [inferred]. City of Calgary 3D (struct 1401348): 13.3-13.5 m [data].
Rooftop plant (DSM bumps above 10.4 m on the low roofs): (-11..1, 6..16) to 14.5 m, (-18..-11, 0..7) to 13.8,
and about six smaller ones 10.5-11.8 m: modelled as boxes (hi tier), tops [lidar], footprints approximate.
**Stack**: LiDAR half-heights span x -36.9..-28.5, y 20..28 (r 4.1), centre (-32.7, 24.3), top 24.6. With the
4 m offset below it stands beside the hall's W wall: model centre (-36.0, 25.4).

## Position

LiDAR (2020), the City aerial (Sep 2026) and the City 3D polygon all put the plant about 4 m E of the OSM ring:
the LiDAR E edges are 24.0 (hall), 18.9 (office strip), 19.6 (S hall) against OSM 20.1, 14.7, 16.0. The model
keeps the OSM position, because the floor plans and the map use it. Street View cameras are moved W by the same 4 m.

## Changes of 2026-12-21 (facades refitted to Street View Jul-Aug 2026)

Sizes come from camera fits on building corners, about +-0.3 m near and +-1 m far. Earlier notes that the hall is
13.35 m high from y 16.3, that the main door is at y 7.7..10.2 and that the stair is on the E face were wrong.

| Part | Model | Source |
|---|---|---|
| Tall hall | x -31.6..20.1, y 21.74..34.1, top 13.35 | [lidar], [seen sv_hallE_long_N, Aug 2026] |
| Strip S of the hall | y 16.3..21.74, top 9.55, E face in line with the hall | [lidar 9.6-9.9], [aerial Sep 2026], [seen sv_hallE_long_N, sv_W_face] |
| Hall skin | green base to 4.6, light horizontal blades 4.6..7.7 in 1.75 m bays, green panels (0.95 m courses) above | [seen sv_hallE_long_N, sv_N_face, sv_W_face, Aug 2026] |
| NE corner | black glazed box, 1.5 m on E, 2.9 m on N, rails every 0.95 m, 0..7.7 | [seen sv_hallE_long_N, Aug 2026] |
| Office strip E wall | y -14.5..16.3, two window bands (0.15..3.8 and 5.7..8.0); panes 1.015 m in groups 2, 3, 3, 4 with red, grey, blue, grey piers between; mint upper panes, whole panes mint in the 2 N groups | [seen sv_office_E_door_b, sv_office_E_door, Aug 2026]; the S-most group is hidden by a tree [inferred] |
| Entrance portal | black box x 14.65..17.9, y -14.5..-5.5, top 5.3 | [plan 01 rooms 111Z, 114], [lidar], [aerial], [seen sv_office_E_door, Aug 2026] |
| S hall and middle block | concrete base to 4.25, green band to 5.3, light panels to 7.95, green top band; S hall base set back 0.4 with brown steel corner posts | [seen sv_SE_stairs_red, sv_SW_W, Jul 2026]; W wall [seen sv_W_face, Aug 2026]; notch W of the link [inferred] |
| Stack | drum r 4.1 with ring ledges, collar r 3.4, cone, top r 2.2, z 24.45 | [lidar], [seen sv_N_face, sv_hallE_long_N, sv_W_face, Aug 2026]; ledge heights approximate |
| Roof | white, green coping; 4 round vents, 11 units | [aerial Sep 2026], tops [lidar] |

The old "vent cap" on the N roof was this stack, seen behind the roof edge: removed.

## Entrances

OSM has no entrance node within 30 m of HP (`osm_doors.py HP`), so there are no node ids.

| Door | Where | Look | Mark |
|---|---|---|---|
| Main entrance | portal E face, y -13.1..-10.9 | glazed pair in grey frames, set back 0.4; storefront N of it to y -6.4, mint row above, glass canopy 2.1 m out on 6 dark brackets, white sign post (left blank) | [seen sv_office_E_door, Aug 2026], [plan 01 lobby 111Z] |
| Hall big door | hall E wall, y 22.8..26.7, 4.1 m high | flush red, in a red base y 21.9..29.5 | [seen sv_hallE_long_N, Aug 2026] |
| Hall man door | same wall, y 28.1..29.1 | flush red | [seen sv_hallE_long_N, sv_hallE_long_door, Aug 2026] |
| Strip door | E face, y 17.9..20.3, 2.4 m high | wide flush red | [seen sv_office_E_door_b, Aug 2026] |
| N door | hall N wall, x -29.7..-24.7, 2.9 m high | wide flush red | [seen sv_N_face, Aug 2026], far: position +-2 m |
| S stair and upper door | S wall at the SE corner, sill 4.9 | galvanised switchback stair, dark steel door | [seen sv_SE_stairs_red, Jul 2026], [plan 01 stair] |
| S ground door | S base wall, x 13.6..14.6 | flush red | [seen sv_SE_stairs_red, Jul 2026] |
| W stair and upper door | W wall, y -1..0, sill 4.9 | same stair, dark steel door | [seen sv_W_face, Aug 2026], [aerial]; lower flight hidden in the photo, copied from the S stair [inferred] |

Cameras: `ent_E_office`, `ent_E_hall`, `ref1_kv_e`; view-only: one per Street View shot (`VIEWS` in build.py).

## Known gaps

- Not modelled: the walled equipment yards W and S, their pipes, the duct from the stack to the hall, the mesh under
  the stairs, the louvred box at the N wall.
- No photo shows the notch between the S hall and the middle block; it repeats the neighbours.
