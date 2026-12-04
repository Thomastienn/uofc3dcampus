# SPT_FIELD_7: Field 7 (grass soccer pitch)

## Goals

| Item | Value | Mark |
|---|---|---|
| Pitch outline | way/189431063 (Field 7, sport=soccer) | [osm] |
| Goals | one full-size portable goal (7.32 x 2.44 m, 2 m deep at the ground, top stays to 0.8 m) centred on each short edge of the OSM outline, mouth into the pitch | [inferred] |
| Goal size | frames on the aerial measure ~7.5 m wide = full-size goals | [aerial] |
| Frame | white square tubes, no net | [inferred] |

On the aerial one full-size goal stands ~12 m inside the west edge, mouth east; no east goal is
visible. The east goal is [inferred].

The viewer draws the pitch as a flat fill of the OSM outline (viewer/src/map/ground/osmGround.ts, kind `pitch`,
0.91 m under the terrain) with no line markings, so the goals sit on the drawn ends rather than where
the aerial caught them. Goals are portable: their real position changes with the season.
