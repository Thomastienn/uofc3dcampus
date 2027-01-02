# SPT_FIELD_2: Field 2 (grass soccer pitch)

## Goals

| Item | Value | Mark |
|---|---|---|
| Pitch outline | way/189431070 (Field 2, sport=soccer) | [osm] |
| Goals | one full-size portable goal (7.32 x 2.44 m, 2 m deep at the ground, top stays to 0.8 m) on the west short edge, mouth into the pitch; none on the east one | [aerial] City of Calgary aerial, Sep 2026 (0.09 m) |
| Goal size | frames on the aerial measure ~7.5 m wide = full-size goals | [aerial] |
| Frame | white square tubes, no net | [inferred] |

On the aerial the pitch has soccer markings but its goals are parked off the field: three frames on
the grass west of it and one by its north-east corner. Two portable bleachers stand north of it and
one bench group south of it (inventory [gap] row, movable): not modelled.

The viewer draws the pitch as a flat fill of the OSM outline (viewer/src/map/ground/osmGround.ts, kind `pitch`,
0.91 m under the terrain) with no line markings, so the goals sit on the drawn ends rather than where
the aerial caught them. Goals are portable: their real position changes with the season.
