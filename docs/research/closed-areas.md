# Closed construction areas: what they cover on the walking graph

Counted 2026-12-23 for issue 19, on `data/graph` as built that day (42,076 campus nodes, 49,979 campus edges).

**Source.** The university's `Construction_Area` map layer, in `data/map_layers.json` (`constructionAreas`). Read on 2026-12-11 and again on 2026-12-23: the same two areas both times, and nothing else in that file changed but its date. The layer has no end dates and none are guessed. An area leaves the app when `scripts/fetch_map_layers.py`, `scripts/fetch_amenities.py --points` and `scripts/build_graph.py` run after the source drops it.

**What they cover.** Each campus walk edge as a straight line, crossed with the outlines (`scripts/nav_closed.py`).

| Area (the source's note) | Size | Walk edges crossing it | Metres inside |
|---|---|---|---|
| Construction Zone. No entry. (west of campus, around x -915, z -243) | 55,227 m² | 194 | 2,647 |
| Lot 13 Closed for TFKB Construction | 5,436 m² | 16 | 157 |

- The Lot 13 outline takes in the sidewalks on its west and south sides, 3.5 to 6 m inside its edge. Whether those are really fenced off is not known; the outline is taken at its word.
- The west area covers residential streets. No building this app has plans for is in either area.

**Who is cut off.** Without the edges in the two areas, 179 nodes lose their way to the rest, all outdoor points inside an area. The same 179 with every card door taken out too, so nobody outside the areas needs a card door they did not need before. From MacEwan Student Centre, every building exit, bus stop, station, car park, outdoor place and residence that had a route still has one, on Best and Accessible, and none of those routes crosses an area or is over 30 m longer.

**Routes before and after**, random pairs with none twice, the code and graph of `main` at `68d9d8fca` against the ones with this change:

| From, to | Preset | Pairs | Crossed an area before | Changed | Changed but had not crossed one | Still cross one, and say so |
|---|---|---|---|---|---|---|
| room, room | Best | 3,000 | 121 | 121 | 0 | 0 |
| room, room | Accessible | 3,000 | 95 | 95 | 0 | 0 |
| outdoors, room | Best | 1,500 | 143 | 137 | 0 | 11 |
| outdoors, room | Accessible | 1,500 | 80 | 78 | 0 | 8 |
| outdoors, outdoors | Best | 1,500 | 102 | 93 | 0 | 22 |
| outdoors, outdoors | Accessible | 1,500 | 83 | 76 | 0 | 24 |

Outdoors is any walkway point within 1,500 m of the campus centre. A route still crosses an area only where it starts or ends inside one. The median detour is 7 to 30 m, the longest 267 m. No pair lost its route and no route gained a card door.
