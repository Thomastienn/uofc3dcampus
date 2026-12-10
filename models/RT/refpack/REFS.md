# RT reference pack

Reeve Theatre, University of Calgary, 210 University Court NW (building 28). Completed March
1981. Architect: Hugh McMillan Architect Ltd. (UCalgary facilities page). Drama department
studio theatre: a faceted theatre drum over a one-storey brick base, with a taller brick SW wing.

Marks: **[seen sv <date>]** = UC Geospatial Street View (view-only, `refs/view_only/SHOTS.md`). **[seen]** visible in a listed photo or Street View screenshot (date given). **[lidar]**
NRCan HRDEM 1 m (2020). **[sat]** Esri World Imagery z20. **[plan]** UCalgary F01-F03 plans in
`plans/`. **[inferred]** deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/25619429
(51.0762834, -114.1308586). z = 0 is 1108.67 m asl = LiDAR datum (1108.34) + 0.33 m, the N
entrance grade. This is the same absolute level as CHE's z = 0, so the CHE-RT link halves meet.

## Sources

See `../refs/SOURCES.md` for URLs and licences.

| File | Date | Face / viewpoint | Used for |
|---|---|---|---|
| ../refs/ref1_qyd_aerial.jpg (CC BY 2.5) | 2000s | Oblique aerial from the S | drum outline; cmp `renders/cmp_ref1_qyd_aerial.jpg` |
| view_only/vo_sv1.png, vo_sv1b.png | Jul 2026 | UC Geospatial photo sphere on the E lawn, h 260 / 215 | NE wall, link, drum E facets, brick and fascia heights |
| view_only/vo_svn1.png, vo_svn2.png | Jun 2026 | Photo sphere on the N loop road, h 180 / 150 | N entrance canopy, posts, N wall |
| view_only/vo_svs1.png, vo_svs.png, vo_svs2.png | May-Jul 2026 | Photo sphere S of the wings, h 0 (the other two: earlier agent, headings unknown) | SW wing frieze, SE wing fascia |
| view_only/vo_esri_z20.jpg | current Esri | Vertical | drum roof, hatches, wing roof units, lobby roof |
| view_only/lidar.* | 2020 | DSM/DTM | every height, drum outline, roof planes |

The E photo sphere's URL position (29.8, 9.7) does not fit the photo: the bearings of the drum's
E facet hips place it at (31.3, 16.5) (hand-placed user photo sphere). Lens heights in all
three spheres read about 3 m above grade (brick, fascia and grade lines in svs1).

## Massing

| Item | Value | Mark |
|---|---|---|
| Base: brick 0-2.9 m, dark ribbed fascia 2.9-4.2 m, gravel roof 3.85 m | LiDAR 4.1-4.2 over datum | [lidar] [seen E, S, N] |
| SW wing (studio 122): brick to 6.4 m, tan ribbed frieze to 7.8 m, roof 7.5 m | LiDAR 7.8-7.9 | [lidar] [seen S] |
| Wing E wall at x 3.5 (the OSM step at x 1.0 is only the low S part) | LiDAR 7.5 vs 4.2 edge | [lidar, sat] |
| Drum roof edge: LiDAR 11 m contour + 0.3 m, 7 sides | `TOP` | [lidar] |
| Drum foot: roof edge offset 3.1 m, clipped inside the base walls on the E | `FOOT` | [lidar]; facet run [inferred] |
| Drum roof: two planes, ridge NNW-SSE; 14.4 m at the ridge, 13.3 W edge, 11.0-11.4 NE/E | fits rms 0.07 / 0.04 m | [lidar] [sat crease] |
| Roof hatches, 5 boxes 0.6 m | sat positions shifted 1.5 m W / 1 m N onto the LiDAR roof | [sat] |
| Raised N lobby roof 5.9 m behind the N wall, x -5..10 | LiDAR 5.5-6.5 among trees, dark box in sat | [sat, lidar]; sides [inferred] |
| Link to Craigie Hall, RT half: roof 3.85 m | matches CHE/build.py LINK | [lidar] [seen sv1] |
| Rooftop units on the wing and SE roof | sat | [sat]; heights [inferred] |

Satellite roof outlines lean (the drum top shows about 2 m off the LiDAR edge on the N and W):
LiDAR wins.

## Faces

- **N (entrance)** [seen Jun 2026, partly behind trees]: buff brick, dark ribbed fascia; deep flat
  canopy x -4.5..4 with a dark ribbed fascia (carries "REEVE THEATRE" letters, not modelled) on
  brown posts; glazed entrance front x -4..3.5 under it. No other N windows seen. Square
  brown posts, flat ribbed fascia, brown rail across the glazing at about 1 m [seen sv Jun 2026 sv_N_main,
  sv_N_storefront]. Leaf count, transom, recess: trees hide the doors [inferred]. The cream-framed gridded
  double door W of the canopy (OSM -14.9,22.9; transom/side lights, step, no canopy) [seen sv Jun 2026
  sv_N_west] sits on the Rozsa side of the brick pier: left to RC.
- **NE wall** [seen Jul 2026]: brick on the S 55 % (washrooms [plan]), glazed corridor wall with
  dark bronze mullions, panes 1.6 m, rails at 1.0 and 2.3 m [seen sv May 2026 sv_E_NE] on the N 45 %, dark fascia from 2.7 m.
- **Link** [seen Jul 2026, CHE]: glazed corridor, dark ribbed fascia; RT models its half only,
  no wall on the cut (CHE's half starts 5 cm past it).
- **SE wall, E wall, SE wing S wall** [seen SE/S Jul 2026; E wall behind trees, inferred]: brick
  and fascia, no windows.
- **SW wing S and W walls** [seen S]: tall buff brick, light tan ribbed frieze; W wall [inferred].
- **W**: party walls with RC (OSM vertices (-15.85, -6.52) to (-14.71, 21.36)); no RT facade.
  The W drum facet foot runs over RC's roof.
- **Drum facets** [seen E, S]: steep dark ribbed metal, vertical ribs (texture, not geometry); hip
  flashings (md) [seen sv1, sv1b, sat]; dark trim round the roof edge (hi) [sat band, sv1 lip].

## hi / md detail

| Item | Tier | Mark |
|---|---|---|
| Hip flashing caps on the drum (not at the two ridge kinks) | md | [seen sv1, sat] |
| Drum roof-edge trim, 0.3 m | hi | [sat dark band]; profile [inferred] |
| Metal cap over the dark fascia and the wing frieze | hi | [seen svs1] |
| Exposed concrete footing at grade on brick walls, to 0.25 m (wing 0.1 m) | hi | [seen svs1 SE wall]; on the other walls [inferred] |
| Wall louvre with a hood on the wing S wall, x -3.5, 0.9 x 0.7 m at 2.65-3.35 m | hi | [seen svs1, placed by sv_cam match] |
| Dark kerb under the NE corridor glass, to 0.35 m | hi | [seen sv1] |
| Drum hatches: curb, overhanging lid, big ones in 3 panels; brown wing unit in 3 panels | hi | [sat]; lid overhang [inferred] |

Not modelled: the "REEVE THEATRE" letters (signage), red fire connections, a small sign, a
mid rail in CHE's link half of the corridor glass (RT's NE wall has it, seen).

## Known gaps

- Facet slope uses one run (3.1 m) everywhere except where clipped on the E.
- Entrance glazing rhythm, canopy depth and post count are approximate (trees).
- No signage text or downspouts (none seen).

## Materials

cf_brick_buff (tint 0.6, 0.62, 0.54), cf_ribbed_dark (fascia, facets, canopy), cf_ribbed_silver
(tan frieze tint, hatches, units), cf_glass_clear, cf_mullion_black, cf_cedar (posts, canopy
soffit), cf_roof_gravel (base, wing, link), cf_roof_white tinted grey (drum roof, lobby roof).
lo: glass and mullions onto ribbed_dark, cedar and silver onto brick, gravel onto roof_white.

## Entrances (modelled with `ak.entrance`)

| Entrance | Where | Look | Mark |
|---|---|---|---|
| Main, N front | N wall u 3.3-11.0 (model x 3.5 to -4.0), under the cedar-post canopy; no OSM node within 30 m | black-framed storefront, 4 leaves of 0.95 m with sidelights, transom, recessed 0.3 m, concrete threshold | position [seen svn1/svn2/UC hero]; leaf count, recess [inferred] |

| NE corridor | NE glazed wall u 10.9-13.2 (OSM (21.1,27.8)/(25.0,22.0) are link ends; exact node unknown) | flush double glazed door, 2 leaves of 0.95 m, dark bronze frame, transom at 2.2-2.7 m, no canopy or steps | look [seen sv May 2026 sv_E_door_zoom, sv_E_NE]; position along the wall [inferred] |

Not modelled: OSM entrance nodes (-14.9, 22.9) (Rozsa side, see N face; RC models it) and
(21.1, 27.8), (25.0, 22.0) (link ends, CHE's half). The NE glazed corridor door is modelled (above).
Cameras: `ent_NE` (E lawn), `ent_N`; view-only `vo_svn_main`, `vo_sve_door` (renders/view_only/, cmp_N_main.jpg, never committed) (before/after `renders/ent_N_before_after.jpg`, old punched glass | `ak.entrance`).
