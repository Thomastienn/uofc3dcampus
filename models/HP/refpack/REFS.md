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
| S | 0 | 0 |
| W | 0 | 1 (rendering, far) |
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
**Stack**: DSM peak 24.6 m centred about (-34.3, 24.3), r about 2.2-2.8 m at 13-24 m, against the W face of the
tall hall. The old build put it at (-37.4, 24.7) from the Esri disc/shadow (30 m tall, 7 m base disc): LiDAR
reads only 5 m at that point, so the disc there is a low pad (not modelled) [lidar vs sat]. Model: 12-sided
taper r 2.8 -> 1.8, top 24.45 [lidar position and height; profile inferred].

## Massing (model rings HALL and LOW in build.py; OSM way/271935039 vertices)

| Block | Extent | Roof z (m) | Source |
|---|---|---|---|
| N tall hall + cogen addition (HALL) | x -32.5..20.1, y 16.3..34.1, with a 0.8 m bump E at y 16.3..21.7 | 13.35 | [lidar] 13.5, City 3D 13.3-13.5 [data], hero ratios [seen] |
| Low union (LOW): old boiler hall M | x -31..6.4, y -6.8..16.3 | 9.55 | [lidar] (old 11.5 was [inferred] from shadows) |
| E office strip (2 storeys) | x 6.4..14.7, y -14.5..16.3 | 9.55 | [lidar]; 2 storeys [plan 02], [seen hero far] |
| Low link C | x -12..6.4, y -14.5..-6.8 | 9.55 | [lidar] (old 7.6) |
| E annex | x 14.7..19.3, y -14.5..-5.5 | 9.55 | [lidar] 9.6 (old 4.5; light roof [seen Esri]); walls [inferred] |
| S hall | x -15.7..16, y -37..-13.6 | 9.55 | [lidar] 9.6-9.8; banding and 1 m overhang [seen ref1] |
| Stack | see above | 24.45 | [lidar] |

The old build split the low part into five rings along roof joints read from Esri; the new build uses one
union ring (one roof, one parapet) and keeps the facade styles by region.

## Facades

- Tall hall [seen hero, E face]: base 0-6.6 m (red on the cogen addition's long E face, green on the other
  faces [inferred] and on the E bump), grey vertical louvre band 6.6-12.6 m (divider 1.8 m, blade pitch
  0.3 m [inferred]), thin green cap to the parapet. Panel joints about 1.2 x 1.5 m [inferred].
- S hall [seen ref1]: concrete base to 4.2 m set back 1 m under the overhanging upper part; dark-green band 4.2-4.9,
  light grey panels (about 1.2 m courses), dark-green top band. M and C faces copy it [inferred].
- Office strip [seen hero, far]: green panels, two strip-window rows, red accent piers, black canopy. Window pitch
  3.0 m, width 2.4 m, red pier pitch 6 m [inferred].
- Annex walls [inferred]: concrete base to 4 m, green above.
- Parapet inner face and roof: white membrane [seen Esri]; coping black [inferred].
- Colours: green 0.27/0.60/0.45, dark green 0.20/0.42/0.30, red 0.72/0.12/0.15 on cf_metal_white [seen hero].

## Entrances

OSM has no entrance node within 30 m of HP (`osm_doors.py HP`; nearer ones at x -41..-56 are emergency
entrances of neighbours). Overpass is blocked from this machine: no node ids. All positions are
[seen hero] or [inferred]; none is [seen] at eye level.

| Door | Where (wall, u) | Look | Mark |
|---|---|---|---|
| Hall E, big door | tall hall E face (x 19.26), u 3.0-6.4 from the S end | ONE flush red panel door, 3 m wide x 3.5 m, no glazing, no canopy, no steps (replaces the old 2 x 2.55 m pair, 6 m high) | [seen sv 2026-08 hallE_long_N, hallE_long_door]; u approximate (trees) |
| Hall E, man door | same face, u 7.0-8.2 | flush red single leaf, 2.2 m | [seen sv 2026-08 hallE_long_door]; u [inferred] (was 10.5-11.7, moved: the NE glazed strip now sits there) |
| Hall E bump, man door | bump E face (x 20.1), u 1.9-3.2 | flush red leaf in the dark green base | [seen sv 2026-08 hallE_long_N]; u approximate |
| Hall NE corner strip | E face u 10.2-12.4 and N face u 0-2.2 | full-height (12.6 m) black-framed glazed strip, transoms every 3 m | [seen sv 2026-08 hallE_long_N]; width approximate |
| Office main entrance | office strip E face (x 14.7), u 13.45-15.95, y about 7.7-10.2 | glazed pair, light grey frames, narrow sidelites, green transom, recess 0.4 under a near-black block; thin dark steel-and-glass canopy 2.3 m out, no columns; white pedestal S of it; flush concrete pad | [seen sv 2026-08 office_E_door, _b]; wall position [inferred] (no OSM node) |
| Office storefront | same face, u 15.95-20.8 | 4 glazed bays, grey frames, green transom row, under the same canopy | [seen sv 2026-08]; extent approximate |
| S hall E, steel stair | S hall E face, u 1-11 | galvanised switchback stair (2 flights both rising N, rails both sides) to a landing at 4.9 m | [seen sv 2026-07 SE_stairs_red]; position [inferred] (angle); mesh enclosure under it NOT modelled |
| S hall E, upper door | upper plane u 9.9-11.1, z 4.9 | single dark steel leaf, landing with rail | [seen sv 2026-07]; position [inferred] |
| S hall E, ground door | base wall u 9.4-10.6 | single flush red steel door, no canopy | [seen sv 2026-07]; position [inferred] |

Colours [seen sv Aug 2026, overcast]: hall and office panels are dark grey-green (0.16, 0.30, 0.25), not the
brighter hero green; office has grey, blue and red accent piers (3 m pitch), light green glazing, near-black block
at the door. Hall louvre band and red base as before. Window rhythm of the office (~3 m bays, 2 rows) kept [seen].
Not covered by any photo (still [inferred]): W and S faces, annex, N face door (none seen), roof plant, parapet.
Vent cap on the N roof [seen sv N face], position approximate.

Cameras: `ent_E_office`, `ent_E_hall`, `ent_E_bump`, `ent_E_stair` in build.py; view-only `sv_office_E_door` (hand-placed, pano position inconsistent with the footprint); main-entrance before/after in
`../renders/cmp_main_entrance_before_after.jpg` (old model left, new right).

## Known gaps

- No S, W or N face photo (only far renderings); those faces repeat the E styles [inferred].
- The vo_hero camera is hand-placed and only roughly matches the photo.
- Rooftop plant footprints and the low pad at the old stack position are approximate / missing.
