# ENG reference pack

Engineering Block G, Schulich School of Engineering (CNRL Engineering Complex), University of
Calgary. Built 2014-16 in the former courtyard of the horseshoe formed by Blocks A (E), C (N),
D (NW) and E (W); opened Nov 2016. Architects Diamond Schmitt + Gibbs Gage. Its south face rises
from a sunken court (B1 walks out onto it) between the SW glass link (to Block E) and the SE glass
pavilion over the sunken theatre stair. The W, N and E walls stand against the old blocks.

Marks: **[seen]** in a listed photo / Street View (ref = committable, vo = view-only), **[lidar]**
NRCan HRDEM 1 m (2020), **[sat]** Esri World Imagery, **[plan]** floor plans in `plans/`,
**[inferred]** deduced, not seen.
Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/452550147
(51.0801556, -114.1320662). z 0 = floor 01 = 1115.5 m asl = LiDAR datum 1111.13 + 4.37 (as ENA-ENF).

## Sources

| Source | Date | Shows |
|---|---|---|
| ../refs/ref1_jgcab_ti.jpg (Commons, CC BY-SA 4.0) | Dec 2016 | from the SE ~140 m, dusk: fins on the S face, mustard penthouse S + E faces, pavilion glass, ENA in front |
| vo_c330, vo_c040, vo_s1 (UC Geospatial photo sphere in the court at x 4.5, y -24.8, Google Maps) | Jul 2026 | S face: glass curtain wall, ~29 white twisting fins, B1 colonnade with round columns and recessed glass; SW link glass over a dark stone base; SE pavilion W face, dark stone stair wall |
| vo_w1 (photo sphere on the plaza at x -13.2, y -35.8) | Jul 2026 | whole S face, mustard penthouse set back above it (the SW corner seems to lean: wide-angle view only), pavilion |
| vo_sat (Esri z20 tiles, `refs/view_only/sat_grid.png`, 10 m grid) | n/d | roof: solar array on the penthouse, atrium skylight N, exhaust fans and 4 units between, link and pavilion roofs; ~0.16 m/m eastward lean |
| sv_* (UC Geospatial, `refs/view_only/SHOTS.md`) | Jun-Jul 2026 | main entrance, court, link: glass colour, fins, doors, panes. **First choice for every S-side facade** |
| aerial_2026.jpg (City of Calgary Pictometry, 0.094 m/px) | 16-18 Sep 2026 | roofs: plan of the penthouse, solar array, stacks, atrium grid, copings. Roof tops shift W by about 1.0 + 0.18 z m and N by 2 m |
| local/refs/eng-hall ad_Schulich_Exterior_2, ad_Schulich_Exterior_south_facade, r_CAL_028746_N131 (architects, view only) | 2016 | pavilion W face pane by pane, vertical W edges, louvres; all of it agrees with the 2026 views |
| LiDAR (`refs/view_only/lidar_heights.txt`) | 2020 | all heights below |
| ENA vo_sv2 (ENA's view-only folder) | Jul 2026 | pavilion from the SE: green glass, 3 storeys |

Street View worked (photo spheres; Google car panos are not in the court). Coverage: S face and
pavilion W face well covered; W face only from above; N and E faces none
(party walls).

## Massing (z above floor 01)

| Item | Value | Mark |
|---|---|---|
| Sunken court | z -4.4, x -17.5..25.6, y -8.9..-27 | [lidar] DTM; [seen] |
| Main block | x -23..36.4, y -8.9..47.1; roof 18.6, glass/coping top 19.8; dark grey flat coping 1.6 m wide on the S and W | [lidar]; coping [aerial 2026]; N wall on the OSM line, 9 cm short of ENC's S face (47.19) and ENB's (47.24); E at ENA's clip (36.45), W at END (-23.08) |
| Storeys | B1 (court) + 01-04 at 4.6 m | [plan] [seen] |
| W wall | vertical at x -23 over the whole depth, above a low roof strip (z 10) along ENE's zigzag parapet | [aerial 2026] straight W edge at x -23.1; [ad 2016] vertical edges; [lidar] half-height at -23.3 for y -6.5, 5 and 30. The leaning glass plane of the 2026-12-10 model was the 1 m LiDAR smearing two steps into one ramp |
| Penthouse | x -20.4..29.35, y -3.4..17.4 (49.7 x 21 m), top 27.0 (roof 26.4 + 0.6 parapet), mustard metal, vertical walls | [aerial 2026] size; [lidar]; [ad 2016] |
| Atrium skylight | x -14.5..32.5, y 31.5..43.5, mono-pitch glass 24.0 (S) to 22.2 (N), glazed clerestory | [lidar] [sat] |
| Roof plant | two pairs of fat ribbed stacks (3.3 and 2.9 m) N of the penthouse, top 30.2; 4 small units S of the atrium; on the penthouse 7 blocks of solar rows, 3 white and 2 grey units | [aerial 2026]; stack height [lidar]; unit heights from their shadows |
| SE pavilion | glass box x 25.4..35, y -28.5..-8.9, z 3.75..14.7; base below it set back to x 26.2..34.6, y -27.0; strip to x 36.4 N of y -17.95 | box [lidar half-height] [sv mainDoors 2026]; base measured on sv_mainDoors (doors 1.8 m behind the box) |
| SW link | x -26..-17.5, y -25.2..-8.9, top 13.4, B1 to F03; terrace at floor 01 in front of its S half (x -17.5..-12, y -25.3..-20.6) | [lidar]; terrace [sv linkE 2026, lidar DSM +0.5, aerial 2026], E end [inferred]; S end at ENE's S part (y -25.3) |

## Facades

| Face | Model | Mark |
|---|---|---|
| S (court) | dark neutral glass, per storey a dark vision band and a paler olive one at the slab, black bars; straight white fins 0.6 m deep every 1.59 m, from the court soffit to 0.25 m over the coping | [sv mainClose, linkE 2026]; the fins do not twist |
| S, court storey | panes 1.6 m wide with one rail at door height, 1.5 m behind 7 round concrete columns (0.7 m); upper panes tinted toward the yellow walls inside; dark soffit | [sv linkE, courtW 2026]; column places from the atrium's 6.42 m grid (6.3 m measured) |
| S over the pavilion and the link | same glass and fins | [ad 2016], [sv mainClose 2026] |
| W | S face pattern without fins | glass [sat]; pattern [inferred], no photo |
| E, N | plain party walls | [inferred], hidden by ENA / ENC |
| Penthouse | mustard metal (cf_metal_white tinted), joints every 1.5 m, two louvres low on the S (x -11.6..-2.6, 1.0..19.3, z 19..22.8) | [sv mainClose 2026], [ad 2016]; the E, N, W sides carry the same joints [inferred] |
| Pavilion box | blue-grey glass, S face 4 columns x 3 rows flush panes, W face 1.35 m + 7 columns, darker slab band at the foot (not on the S), white roof edge; white braces seen through the W glass drawn as flat strips | [sv mainS, courtW 2026], [ad 2016]; E face [ad 2016] |
| Pavilion base | dark glass; W face glazed to the court for 10.2 m, then dark stone behind the stair | [sv courtClose 2026] |
| Link | blue-grey panes 1.5 m wide, bars at z 1.86 3.1 3.74 5.75 7.0 7.7 9.85 11.1 12.07, paler slab bands; dark stone base to u 11.9, then glass around the court door | [sv linkE 2026] |

All glass is cf_glass_clear darkened per part, so hi, md and lo keep the same shades.

## ref1 camera

Fixed-height (1.7 m) least-squares fit (scratch, not committed), rms 3.0 px at 768 x 469:
penthouse SW top (-18.9, -5, 27) -> (523.5, 275); SE top (30.5, -5, 27) -> (659.5, 242.5); NE top
(30.5, 21, 27) -> (717, 247.5); S face W top (-22.15, -8.9, 19.8) -> (505.5, 296.5). Result loc
(82.9, -101.9, 1.7), target (12.1, -73.8, 26.1), 16.1 mm. The old model's fit used wrong heights
(penthouse 22.5).
The penthouse moved to y -3.4..17.4, x ..29.35 (LiDAR, 2026-12); the camera was kept: on the new
corners it misses by 0.9, 0.8, 10.8 (NE top) and 3.8 px, rms 5.8 px.

## Name on the pavilion

White lettering and a small red mark on the S face glass, z 4.8-5.8 [seen SV Jun 2026, 51.079739,-114.1316]. The red mark is drawn
as a plain block: no picture shows its shape.

## Known gaps

- No photo from 2020 on of the W, N and E faces (party walls, W seen only from above).
- The library glass is opaque: lit floors and yellow walls behind it are only hinted at by the tints.
- check:ground reports a float at the S face: that is the soffit and the fins hanging over the court, 1.5 m out of the B1 glass.
- Below-grade faces (court, z < 0) need the viewer to show the sunken court; the AO bake and the
  renders put the ground at z -4.4 (local patch in build.py).
- The link's S face and the low strip's base wall are plain because ENE covers them; they look bare
  when ENG is viewed alone.
- The pavilion's NE strip x 35..36.4 north of y -17.95 sits against ENA's S face (y -17.9).

## Entrances

Eye-level Street View of May-Jul 2026 (view_only). Positions are the OSM nodes (all access=permissive).

| Entrance | Position | Look |
|---|---|---|
| Main, SE pavilion S face, plaza z 0 | [seen] OSM node (30.8, -27.2) entrance=main, level 1 | [sv mainDoors 2026] three separate door pairs in light grey aluminium, mid rail and two lites per leaf, dark posts between, dark transom, sidelights, flat threshold, under the box; opener post at the E end |
| Pavilion W face, court level (u 1.5..3.7, z -4.4) | [seen] OSM node (25.2, -11.5), level 0, 1 m outside the set-back glass | [sv courtClose 2026] one pair, same leaves, flush in the glass |
| SW link E face, court level (u 12.7..14.7) | OSM node (-19.3, -11.5), level 0, snapped to the face | [sv linkE, linkE2 2026] one pair in a glazed bay beside the stone |
| SW link E face, plaza level z 0 (u 2.0..4.0) | OSM node (-19.2, -22.2), level 1, snapped as above | [sv linkE 2026] light frame at terrace level; leaves [inferred] as the others. The 8 steps down of the older model are gone: the terrace is level with the door |

Not modelled: OSM (44.3, -17.9) double locked door (ENA's side), (-40.6, 26.5) and (-40.7, -7.5) (END / ENE, W of ENG's W wall).
`ent_Spav` and `ent_Lplaza` render with `MK_GROUND=-0.02` (the render ground is at the court). `renders/cmp_ent_Spav.jpg`: after (left) | before (right).
