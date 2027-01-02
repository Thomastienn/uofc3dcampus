# Southeast of the main campus: where each thing in `viewer/src/map/ground/details/seen/southeast.ts` was seen

A = City of Calgary aerial, Sep 2026, 0.09 m/px, read on 2027-01-01. Street View had stopped serving, so nothing here was seen from the ground. Positions are world metres, good to about 0.5 m.

**Lean.** The aerial shows tall roofs away from where they stand. Roof corners of `models/AB` (LiDAR) against the same corners in A: the top roof of the Arts Building lies 3.5 m (west end) to 6.6 m (east end) too far west, the level 6 roof 4.4 to 6 m, the tower at the bridge 2.5 m. Everything on that roof is moved by a linear fit of those corners, here and in `south.ts`, good to about 0.7 m.

**Poles.** The foot of a pole is the south end of its shadow. Shadows are 1.37 times as long as things are high (gate pylon 3.0 m, shadow 4.1 m).

| What | Where (x, z) | Seen or approximate |
|---|---|---|
| 3 directional boards (`board_slate`) | 139.1, 241.8; 313.4, 244.1; 134.2, 263.5 | foot and shadow seen; which side is the front approximate. A fourth foot at 362.1, 214.6 has no shadow: a bare slab, left out |
| 5 pipes side by side (`roof_pipe_bank`) | aerial -51.5, 287.5 | run, corner and dark boxes at the east end seen; 0.38 m thick, 0.6 m up approximate |
| 2 duct runs, 2 white units, flat and long skylights | Arts Building roof | seen; each white unit is drawn as two `roof_unit`, the tower's has three fans in reality; that the grey slabs are skylights is approximate |
| 48 low posts (`post_low`) | 279.9..372.8, 336..365 | shadows seen, 2 m apart; timber and 0.18 m thick approximate, 0.65 m high from the shadow |
| Tall sign (`sign_tall`) | 258.6, 370.7 | 6 m high, panel 2.8 m wide from 1.8 m up (shadow); colour and face not seen, so drawn blank |
| 2 cabinets | 249.3, 371; 251.2, 370.4 | tops seen; fronts approximate |
| 14 barriers in the lot south of 24 Avenue | 335..389, 354..379 | seen; the four by the cross lane are yellow in reality, `jersey_barrier` is white |
| White barrier at the end of a walk | 194.1, 210.6 | seen; that it is a road barrier approximate |
| Path lights and arc poles with banners | 72.2, 313.2 and others | shadow of the banners seen, their colour approximate |
| Street light by the arch, one at the bus loop bend | 83.9, 307; 200.6, 206 | foot and head seen |
| Manholes and a drain | roads and lots | seen |
| Street lights moved (`MOVED` in `furniture.ts`) | 26 of lamps.json | foot of the shadow seen; the one of 311, 272 and its two neighbours from the shadow of the lamp head, as cars hide the foot |
| Bus loop shelter | 202.5, 221.5 | seen; drawn 1.5 m southeast, clear of the walk as the map has it |
| Entrance wall, flags, gate 2 pylon | 123.1, 341.3; 119..127, 338.7; 179.8, 356.9 | `models/STR_SIGNS`: wall 10.9 m long, facing south; the OpenStreetMap node of gate 2 is 30 m off |
