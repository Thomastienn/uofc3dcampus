# Closed construction areas: what they cover on the walking graph

Counted 2026-12-23 for issue 19, on `data/graph` as built that day (42,076 campus nodes, 49,979 campus edges).

**Source.** The university's `Construction_Area` map layer, in `data/map_layers.json` (`constructionAreas`). Read on 2026-12-11 and again on 2026-12-23: the same two areas both times, and nothing else in that file changed but its date. The layer has no end dates and none are guessed. An area leaves the app when `scripts/fetch_map_layers.py`, `scripts/fetch_amenities.py --points` and `scripts/build_graph.py` run after the source drops it.

**What they cover.** Each campus walk edge as a straight line, crossed with the outlines (`scripts/nav_closed.py`).

| Area (the source's note) | Size | Walk edges crossing it | Metres inside |
|---|---|---|---|
| Construction Zone. No entry. (west of campus, around x -915, z -243) | 55,227 m² | 194 | 2,647 |
| Lot 13 Closed for TFKB Construction | 5,436 m² | 16 | 157 |

- The Lot 13 outline takes in the sidewalks on its west and south sides, 3.5 to 6 m inside its edge. Both are fenced off (below).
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

## The outlines against the real fences (2026-12-29)

The university's layer was last edited on 2026-08-24 and still lists the same two outlines. They were laid over the City's aerial of 16-18 September 2026 (EagleView, 7.5 cm a pixel), the newest sharp photo found.

| Place | The outline | The aerial | Now |
|---|---|---|---|
| Lot 13, west and south sidewalks | closed | inside the fence, dug up | closed |
| Lot 13, southeast corner | closed to the kerb | the fence bends back; grass and sidewalk are free | open |
| Lot 13, road south of the fence | not said | a lane 1.5 to 3 m wide between the fence and concrete barriers. Both crosswalks end in it, and people walk one | a walkway (`lanes`), with a raised kerb at its east end, so step-free routes avoid it there |
| West area, northwest corner | its edge cuts 0.6 m into the bike path | the fence is about 10 m further in | open |
| Kovitz Avenue, and McCaig Street south of it | closed | cars parked along both, clear sidewalks | open |
| Norford Avenue, and McCaig Street north of Kovitz | closed | paved and empty, cones across the west end | closed |

- OpenStreetMap drew the Kovitz sidewalks on 27-28 November 2026, with no closure tag.
- University District's 2026 construction review (18 December 2026) says of this area: "Completed surface improvements and street light energization". It does not say that Norford is open, so it stays closed.
- No written source gives the fences or a detour for either area. Whether the lane at Lot 13 is still there in December is not known.

The fences are in `data/worksites_manual.json` and stand in for an outline only while the university lists that very one. The west area went from 194 closed walk edges to 147 (2,761 m to 1,974 m). Crowsnest Hall to ICT went from 484 m to 388 m. Of 600 random pairs within 350 m of Lot 13, on Best, 145 got shorter (median 15 m, longest 106 m) and none lost its route; 8 got longer in metres, as they swap a road or a way through a building for a sidewalk.
