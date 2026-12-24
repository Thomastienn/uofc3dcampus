# Closed areas and lit paths: the counts (issues 19 and 20)

Counted 2026-12-23 on `data/graph` as built that day (42,076 campus nodes, 49,979 campus edges), `data/map_layers.json` read 2026-12-11, `data/lamps.json` read 2026-12-23.

## Closed areas

Method: each campus walk edge as a straight line, crossed with the two `constructionAreas` outlines (`scripts/nav_outside.py`).

| Area (the source's note) | Size | Walk edges crossing it | Metres inside |
|---|---|---|---|
| Construction Zone. No entry. (west of campus, around x -915, z -243) | 55,227 m² | 194 | 2,647 |
| Lot 13 Closed for TFKB Construction | 5,436 m² | 16 | 157 |

Both cover walkable paths, so routes go around them. The Lot 13 outline takes in the sidewalks on its west and south sides, 3.5 to 6 m inside its edge. Whether those sidewalks are really fenced off is not known; the outline is taken at its word.

- Without the edges in the two areas, 179 nodes are cut off from the rest, all of them inside an area. The same 179 with every card door taken out too. So everywhere outside the areas can be reached without crossing one and without a card door that was not needed before.
- The layer was asked again on 2026-12-23: it still lists both, was last edited 2026-08-24, and has no date field but that.
- Buildings in the areas: none that this app has plans for.

Routes before (branch point `ecd82e42b`, its graph) against after, random pairs, with Lit paths off:

| From, to | Preset | Pairs | Changed | Changed but had not crossed an area | Still cross one |
|---|---|---|---|---|---|
| room, room | Best | 3,000 | 119 | 0 | 0 |
| room, room | Accessible | 3,000 | 70 | 0 | 0 |
| outdoors, room | Best | 1,500 | 114 | 0 | 9 |
| outdoors, room | Accessible | 1,500 | 89 | 0 | 9 |
| outdoors, outdoors | Best | 1,500 | 93 | 0 | 20 |
| outdoors, outdoors | Accessible | 1,500 | 77 | 0 | 18 |

Outdoors is any walkway point within 1,500 m of the campus centre. Those that still cross an area had no other way: only points inside an area are cut off (above). The median detour is 9 to 20 m, the longest 274 m. No route gained a card door. Apart from the new `closed` and `lit` marks, every file of the rebuilt graph is equal to the one before.

## Lit paths

Lamps: the 830 of `data/lamps.json` and the 114 OpenStreetMap maps, at 928 spots (a double arm is one pole): 359 path lamps, 569 street lights.

**Distance.** In a row of lamps each has a neighbour on both sides, so the distance to the second-nearest lamp of its kind stands for the spacing. A path counts as lit when its middle is within half of that, so the middle of a gap between two lamps still counts.

| Kind | Nearest lamp, median | Second-nearest, median | Counts as lit within |
|---|---|---|---|
| Path lamp | 17.6 m | 24.1 m | 12 m |
| Street light | 32.9 m | 45.0 m | 22 m |

**Count.** In the area the lamps were surveyed in (`on_main` in `scripts/fetch_osm.py`), walkways without the straight walks over plazas:

- 38 of 64 km lit (60%), some part of 926 of 1,370 ways. All outdoor edges there, roads and plazas included: 77 of 141 km (54%).
- So neither nearly all nor nearly none: the setting can change routes.

**Effect.** 1,200 random pairs of rooms on campus whose Best route is over 20 m outside, 415 m outside on average, 204 m of it with no lamp near; 9 were wholly lit.

| An unlit metre counts | Routes changed | Unlit metres left (average) | Longer by: median, 9 in 10 under, most |
|---|---|---|---|
| 1.7 times | 88% | 100 | 22, 65, 171 m |
| **3 times (built)** | 96% | 75 | 43, 109, 269 m |
| 5.2 times | 99% | 53 | 93, 209, 484 m |
| 9 times | 99% | 45 | 121, 288, 644 m |

Three times is the middle of the other route sliders. Past it, each unlit metre saved costs more and more walking.

## How good the guess is

The issue says no source names lit paths. One does in part: OpenStreetMap tags 7 km of these walkways `lit=yes`, and 0.1 km of all outdoor ways `lit=no`. The tag wins over the lamps.

It also tests them, and they do poorly: the lamps alone mark 58% of the `lit=yes` walkways, against 55% of all walkways. So a lamp near a path says little about OpenStreetMap calling it lit. The lamp survey misses lights under trees and in the shadow of buildings, and lights on walls are not in it at all. "No lamp known" does not mean dark, and the setting is a guess to be labelled as one, not a safety feature. Outside the surveyed area a path only counts as lit by OpenStreetMap's tag.
