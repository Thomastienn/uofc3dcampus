# RT reference pack

Reeve Theatre, University of Calgary, 210 University Court NW (building 28). Completed March
1981. Architect: Hugh McMillan Architect Ltd. (UCalgary facilities page). Drama department
studio theatre: a faceted theatre drum over a one-storey brick base, with a taller brick SW wing.

Marks: **[seen sv <date>]** = UC Geospatial Street View (view-only, `refs/view_only/SHOTS.md`). **[seen]** visible in a listed photo or Street View screenshot (date given). **[lidar]**
NRCan HRDEM 1 m (2020). **[aerial]** City aerial, Sep 2026. **[plan]** UCalgary F01-F03 plans in
`plans/`. **[inferred]** deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/25619429
(51.0762834, -114.1308586). z = 0 is 1108.67 m asl = LiDAR datum (1108.34) + 0.33 m, the N
entrance grade. This is the same absolute level as CHE's z = 0, so the CHE-RT link halves meet.

## Sources

See `../refs/SOURCES.md` for URLs and licences.

| File | Date | Face / viewpoint | Used for |
|---|---|---|---|
| ../refs/ref1_qyd_aerial.jpg (CC BY 2.5) | 2000s | Oblique aerial from the S | drum outline; cmp `renders/cmp_ref1_qyd_aerial.jpg` |
| view_only/sv_N_main, sv_N_storefront, sv_N_west, sv_N_NEdoor (.png) | Jun 2026 | UC Geospatial photo sphere on the N loop road | N lobby front, its roof, brick ends |
| view_only/sv_E_NE, sv_E_door_zoom, sv_E_wall, sv_E_far (.png) | May 2026 | Photo sphere on the E lawn | NE wall, link, E door, drum E facets |
| view_only/sv_S, sv_S_w, sv_S_e (.png) | May 2026 | Photo sphere S of the wings | fascia, both bricks, wing frieze, drum S facets, dormers |
| City aerial (Pictometry), 0.094 m/px, local only | Sep 2026 | Vertical, leans about 0.18 m per m of height to the W | roofs, hatches, dormers, rooftop units, wing E wall |
| view_only/lidar.* | 2020 | DSM/DTM | heights, drum outline, roof planes, slope of the N roof |

The URL positions of the three spheres are 2-7 m off. Bearings and heights of the wall corners and fascia
edges put them at N (-0.8, 31.6), E (30.3, 15.45), S (4.85, -33.2), lens 3 m above grade (`PANO_*` in
build.py); every wall corner then lands within about 0.3 m. The LiDAR walls sit (+1.2, -0.3) m off the OSM walls:
the drum is shifted back by that much.

## 2026-12 round: what changed

| Part | Before | Now | Source |
|---|---|---|---|
| N front | 7.5 m of glass behind three cedar posts, flat box canopy, box roof behind | 15 m of glass (x 5.55 to -9.4) in 6 bays, brown posts in the middle and at both ends, broad mid rail, ribbed metal roof rising from a low eave into the drum | sv_N_main, sv_N_storefront, sv_N_west, Jun 2026; LiDAR section |
| Fascia | flat, blue-black | olive-brown, real ribs every 0.25 m, dark cap | sv_S, sv_E_door_zoom, May 2026 |
| E door | in the NE wall | in the link wall, 5.6-7.4 m from the inner corner, with a broad brown post | sv_E_NE, sv_E_door_zoom, May 2026; OSM node (25.0, 22.0) |
| NE wall, link glass | blue, black frames, 1.6 m panes | dark, brown frames, 2.1 and 1.85 m panes, mid rail | sv_E_NE, May 2026 |
| Brick | one brick | buff-yellow wing, brown-buff base | sv_S, May 2026 |
| SW wing | E wall at x 3.5, frieze from 6.4 m, upright | E wall at x 1.9, frieze from 5.6 m, leans in 0.27 m | sv_S, sv_S_w, May 2026; aerial Sep 2026 |
| Drum | blue-black all round, about 1 m too large on the S | light grey S, SE, SW facets, slate-dark N and E, edges refitted | sv_S, sv_E_wall, May 2026; LiDAR; aerial Sep 2026 |
| SE facet | bare | two duct dormers with louvred cheeks | sv_S_w, May 2026; aerial Sep 2026 |
| Roofs | yellow-tan wing, blue-white drum | grey-beige gravel, warm light grey drum | aerial Sep 2026 |

## Massing

| Item | Value | Mark |
|---|---|---|
| Base: brick 0-2.9 m, olive ribbed fascia 2.9-4.2 m, gravel roof 3.85 m | LiDAR 4.1-4.2 over datum | [lidar] [seen E, S, N] |
| SW wing (studio 122): brick to 5.6 m, leaning tan ribbed frieze to 7.8 m, roof 7.5 m | LiDAR 7.8-7.9 | [lidar] [seen sv_S] |
| Wing E wall at x 1.9 (the OSM step at x 1.0 is only the low S part) | sv_S 1.9-2.1, aerial 1.6, LiDAR 2.1 after its shift | [seen, aerial, lidar] |
| Drum roof edge and foot, 7 sides | `TOP`, `FOOT`: lines through the LiDAR sections of each facet | [lidar]; foot clipped inside the base walls on the E [inferred] |
| Drum roof: two planes, ridge NNW-SSE | fits rms 0.07 / 0.04 m | [lidar] [aerial crease] |
| Roof hatches, 5 boxes 0.6 m | aerial positions less its lean | [aerial]; height [inferred] |
| N lobby roof: eave 0.35 m out at z 3.6, rises 0.5 m per m into the drum at about 5.8 m | sv_N_storefront; LiDAR 4.9 / 5.3 / 5.9 m at 2 / 3 / 4 m from the wall | [seen, lidar] |
| Dormers on the SE facet, 1.8 m wide, lid from about 9.5 m | aerial, sv_S_w | [seen]; how far down their fronts reach [inferred] |
| Link to Craigie Hall, RT half: roof 3.85 m | matches CHE/build.py LINK | [lidar] [seen sv1] |
| Rooftop units on the wing and SE roof | aerial | [aerial]; heights [inferred] |

## Faces

- **N** [seen Jun 2026, partly behind trees]: brown-buff brick at both ends, 15 m of glass between, dark brown frames
  every 2.5 m, mid rail at 1.2-1.5 m, a blank board where the name is (no letters modelled), sloped metal roof.
  The cream gridded double door W of the brick pier (OSM -14.9, 22.9) [seen sv_N_west] is RC's.
- **NE wall** [seen May 2026]: brick, then 6.25 m of glass in 3 panes to the link corner. No door.
- **Link** [seen May 2026]: RT models its half only, no wall on the cut. The E door straddles the cut, so it stands
  0.14 m proud, in front of CHE's glass. Its N side copies the S side's panes [inferred; sv_N_NEdoor shows glass there].
- **SE wall, E wall, SE wing S wall** [S seen May 2026; E wall behind trees, inferred]: brick and fascia, no windows.
- **SW wing** [S, E seen May 2026]: buff-yellow brick, tan frieze, hooded louvre at x -2.85; W wall [inferred].
- **W**: party walls with RC (OSM vertices (-15.85, -6.52) to (-14.71, 21.36)); no RT facade. The W drum facet
  runs down over RC's roof.

## Known gaps

- N front: trees hide the bay x 0.6-3.1 in every photo, so whether it holds a door is not known.
- No photo from 2020 or later of the wing W wall, the SE wing E wall and the W side.
- Brick mortar is paler in the photos than in the shared brick texture.
- Name letters "REEVE THEATRE" modelled on the board [seen sv N sphere, Jun 2026].
- Not modelled: red fire connections, a small sign.

## Materials

cf_brick_buff (two tints), cf_ribbed_silver (fascia, frieze, drum, N roof, units: tints), cf_glass_clear (smoked, as
CHE's link), cf_mullion_bronze (frames, rails, posts, doors), cf_roof_white (tinted: gravel, drum roof, caps, footing).
lo: glass and bronze onto cf_ribbed_silver.

## Entrances (modelled with `ak.entrance`)

| Entrance | Where | Look | Mark |
|---|---|---|---|
| E door | link S wall, 5.6-7.4 m from the inner corner, OSM node (25.0, 22.0) | brown double door, glass above, solid panels below, transom, broad brown post on the right | position and look [seen sv_E_NE, sv_E_door_zoom, May 2026] |
| N lobby | N wall, bay x 0.6-3.1 | glazed pair in the lobby glass | kept from the earlier model; [inferred], trees hide the bay |

Not modelled: OSM node (-14.9, 22.9) (RC models it) and (21.1, 27.8) (N side of the link).
Cameras: `ent_NE` (E lawn), `ent_N`; view-only `sv_*` (before renders: renders/view_only/before_*).
Before/after of the N front: `renders/ent_N_before_after.jpg`.
