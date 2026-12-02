# HP reference pack

Heating Plant (Central Heating and Cooling Plant), University of Calgary, 3550 24 Avenue NW,
campus building 9. Built 1966, expanded about 1970-73. Cogeneration addition, office addition
and new exterior cladding about 2010-11 (Stantec, "University of Calgary cogeneration system and
energy infrastructure improvements").

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from `plans/`. **[inferred]** =
deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/271935039
(51.0749986, -114.1387062), z = 0 at grade (floor 01).

## Photos

All sources, authors and licences are in `../refs/SOURCES.md`.

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/ref1_kv_e.jpg | CC BY-SA 4.0 | S hall SE corner and E face, from the E access road, ~45 m | Concrete base (~4 m) under a slightly overhanging upper part; dark-green band, light grey horizontal metal panels, dark-green top band; NE stair beyond |
| view_only/vo_hero768.jpg | all rights reserved | Tall hall E face, from the NE, close, raking view S | Green panel base on the 5.4 m bump with a red man door; long E wall with red base, big red double door and a red man door; grey vertical louvre band to just under the roof; thin green cap. Office strip (2 storeys, green panels, strip windows, black entrance canopy) beyond, set back W |
| view_only/kv_24893513, kv_30416206.jpg | CC BY-SA 4.0 (kept local) | S hall E face and NE stair, from the E | Same banding as ref1; steel stair at the S hall's N end |
| view_only/vo_cogen_views.jpg | all rights reserved | 2008 renderings from SW, SE, N | Dark box with a tall free-standing stack at the W side |
| view_only/vo_esri_sat*.jpg | Esri terms | Roof | Flat white membrane roofs, block joints, rooftop units, stack disc at the NW |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| E | 1 (ref1, S hall only) | 4 (hero, 3 KartaView) |
| S | 0 | 0 |
| W | 0 | 1 (rendering, far) |
| N | 0 | 1 (rendering, far) |
| Roof | 0 | 2 (Esri) |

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

## Massing (model blocks, from OSM split along roof joints seen on Esri)

| Block | Ring | Roof z (m) | Source |
|---|---|---|---|
| N tall hall + cogen addition | x -32.5..20.1, y 16.3..34.1, with a 0.8 m bump E at y 16.3..21.7 | 13.2 | City 3D max 13.3-13.5 [seen data]; hero ratios [seen] |
| Middle (old boiler hall) | x -31..6.4, y -6.8..16.3 | 11.5 | [inferred] from shadows |
| E office strip (2 storeys) | x 6.4..14.6, y -14.5..16.3 | 9.6 | 2 storeys [plan 02], [seen hero far] |
| Low link | x -12..6.4, y -14.5..-6.8 | 7.6 | [inferred] from shadows |
| E annex | x 14.7..19.3, y -14.5..-5.6 | 4.5 | [seen Esri] roof; walls [inferred] |
| S hall | x -15.7..16, y -37..-14.5 | 9.0 | [seen ref1] banding; height [inferred] from ref1 proportions |
| Stack | centre (-37.4, 24.7), r 3.5 at base, 1.6 at top | 30 | [seen Esri] disc and shadow; height from shadow length [inferred]; not in City data |

All roofs: flat membrane with a 0.6 m parapet [seen Esri]. Rooftop units not modelled.

## Faces

### East (best documented)
- **N hall long E wall (y 21.7..34.1)** [seen hero]: red panel base 0-6.6 m (ratios along the
  photo's verticals give 6.2-7.4 m), red double door about u 2.5-8 from the S end, about 6 m
  tall; red man door near the N end; grey vertical louvres 6.6-12.6 m; green cap to 13.2 m.
- **Bump (y 16.3..21.7)**: green panel base with a red man door, louvres above [seen hero].
- **Office strip**: green panels with two strip-window storeys [seen hero, far].
- **E annex**: concrete base, green band [inferred].
- **S hall**: concrete base 0-4.2 m set back 1 m under the upper part; dark-green band
  4.2-4.9 m; light grey horizontal panels; dark-green top band [seen ref1, KartaView].
- The NE steel stair of the S hall is not modelled.

### North, West, South [inferred]
- Same cladding families as the E face: N hall green panels and louvre band (N and W faces);
  middle and S hall re-clad with concrete base, green bands and light panels. No photo found.
- The stack stands about 5 m W of the N hall [seen Esri].

### Roof
White membrane on all blocks [seen Esri]; rooftop units and skylights skipped.

## Findings that change the model
1. Hall louvre band runs 6.6-12.6 m, almost to the roof (earlier draft had 5.3-9.6 m with a tall
   green upper band). Red base and doors re-placed from the hero view.
2. The hero photo is perspective-corrected (shifted lens): a centred pinhole camera cannot fit
   it (rms > 20 px), so its compare camera is hand-placed.
