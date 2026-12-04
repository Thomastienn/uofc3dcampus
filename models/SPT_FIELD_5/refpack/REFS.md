# SPT_FIELD_5: Field 5 (grass soccer pitch, lit)

## Goals

| Item | Value | Mark |
|---|---|---|
| Pitch outline | way/189431067 (Field 5, sport=soccer, lit=yes) | [osm] |
| Goals | one full-size portable goal (7.32 x 2.44 m, 2 m deep at the ground, top stays to 0.8 m) per end, mouth into the pitch. East: on the painted goal line, lat 51.0763953 lon -114.1396629, 7.8 m inside the OSM east edge. West: on the midpoint of the OSM west edge (the aerial puts it ~2 m further west, off the drawn fill) | [aerial] east [osm] west |
| Goal size | frames on the aerial measure ~7.5 m wide = full-size goals | [aerial] |
| Frame | white square tubes, no net | [inferred] |

The viewer draws the pitch as a flat fill of the OSM outline (viewer/src/map/ground/osmGround.ts, kind `pitch`,
0.91 m under the terrain) with no line markings. The painted pitch on the aerial is shorter than the
OSM outline, so the east goal stands inside the drawn east end. The aerial east goal is ~3 m deep at
the ground; the model keeps 2 m. Goals are portable: their real position changes with the season.

## Light poles

| Item | Value | Mark |
|---|---|---|
| Lighting | `lit=yes` on the pitch | [osm] |
| Count | 3 per long side, 6 in all; the poles and their shadows are clear on the aerial | [aerial] |
| East-west positions | lon -114.14080, -114.14027, -114.13972, read off the aerial | [aerial] |
| North-south | 1 m outside the drawn north and south edges (the aerial puts the south row ~3 m inside the OSM edge) | [inferred] |
| Height | 15 m: the shadows are ~21 m long, and tree shadows in the same image suggest a sun ~35-40 deg up | [inferred] |
| Head | cross arm with 2 floodlights aimed at the pitch (the aerial shows two lamps per pole) | [aerial] |
| Pole | galvanised, tapered hexagon 0.28-0.14 m | [inferred] |
