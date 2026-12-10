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
| vo_w1 (photo sphere on the plaza at x -13.2, y -35.8) | Jul 2026 | whole S face, mustard penthouse set back above it, SW corner glass leaning back, pavilion |
| vo_sat (Esri z20 tiles, `refs/view_only/sat_grid.png`, 10 m grid) | n/d | roof: solar array on the penthouse, atrium skylight N, exhaust fans and 4 units between, link and pavilion roofs; ~0.16 m/m eastward lean |
| LiDAR (`refs/view_only/lidar_heights.txt`) | 2020 | all heights below |
| ENA vo_sv2 (ENA's view-only folder) | Jul 2026 | pavilion from the SE: green glass, 3 storeys |

Street View worked (photo spheres; Google car panos are not in the court). Coverage: S face and
pavilion W face well covered; W lean face only from the satellite + LiDAR; N and E faces none
(party walls).

## Massing (z above floor 01)

| Item | Value | Mark |
|---|---|---|
| Sunken court | z -4.4, x -17.5..25.6, y -8.9..-27 | [lidar] DTM; [seen] |
| Main block | x -23..36.4, y -8.9..47.1; roof 18.6, glass/coping top 19.8 | [lidar]; N wall on the OSM line, 9 cm short of ENC's S face (47.19) and ENB's (47.24); E at ENA's clip (36.45), W at END (-23.08) |
| Storeys | B1 (court) + 01-04 at 4.6 m | [plan] [seen] 5 glass rows from the court |
| W lean face, y -8.9..21 (to the penthouse top over y -3.4..17.4) | one glass plane leaning in, x -26.7 at z 9.7 to x -18.9 at z 27; starts above ENE's roof (12.0); mustard over 22.6 | [lidar] 7 m ramp in the DSM; [sat] glass strip + 2 m mustard strip; leaning SW corner [seen w1] |
| Penthouse | x lean..29.35, y -3.4..17.4, top 27.0 (roof 26.4 + 0.6 parapet), mustard metal, solar array | [lidar shoulders] [sat: 20 m deep, roof leans ~5 m E] [seen w1, ref1] |
| Atrium skylight | x -14.5..32.5, y 31.5..43.5, mono-pitch glass 24.0 (S) to 22.2 (N), glazed clerestory | [lidar] [sat] |
| Roof plant | 2 x 3 exhaust fans at y 22.8 (x -1 to 30.0, x 12.5 to 24.0), 4 units 1.8 m at y 28 | [sat]; heights [lidar] (stack 30.4); sizes [inferred] |
| SE pavilion | x 25.6..35 (36.4 north of y -17.95), y -27.3..-8.9, top 14.7 | [lidar] |
| SW link | x -26..-17.5, y -25.2..-8.9, top 13.4, B1 to F03 | [lidar]; S end at ENE's S part (y -25.3) |

## Facades

| Face | Model | Mark |
|---|---|---|
| S (court) | full-height glass, transoms at each floor, 28 white blades 0.6 m wide twisting +-35 deg; cap band; B1 glass set back 1.5 m behind 5 round columns | [seen]; twist pattern [inferred] |
| S above the pavilion | glass curtain 14.7..19.8 | [inferred] |
| W lean | glass, bars every ~1.6 m and at floors 13.8, 18.4 | [sat]; bar pitch [inferred] |
| W north of the lean, above END | glass 13.2..19.8 | [inferred] |
| E, N | plain party walls | [inferred], hidden by ENA / ENC |
| Penthouse S, N, E | mustard metal (cf_metal_white tinted), seams every 3 m | [seen]; seams [inferred] |
| Pavilion | glass, mullions 1.5 m, transoms 4.6/9.2; W face B1: glass doors (N 6 m) and dark stone (S) with a stair up to the plaza; S/E plinth below plaza grade | [seen c040, w1]; plinth [inferred] |
| Link | E face glass over a dark stone B1 base; S face on ENE (plain) | [seen c330] |

Glass tinted (0.68, 0.82, 0.74) toward the photos' grey-green.

## ref1 camera

Fixed-height (1.7 m) least-squares fit (scratch, not committed), rms 3.0 px at 768 x 469:
penthouse SW top (-18.9, -5, 27) -> (523.5, 275); SE top (30.5, -5, 27) -> (659.5, 242.5); NE top
(30.5, 21, 27) -> (717, 247.5); S face W top (-22.15, -8.9, 19.8) -> (505.5, 296.5). Result loc
(82.9, -101.9, 1.7), target (12.1, -73.8, 26.1), 16.1 mm. The old model's fit used wrong heights
(penthouse 22.5).
The penthouse moved to y -3.4..17.4, x ..29.35 (LiDAR, 2026-12); the camera was kept: on the new
corners it misses by 0.9, 0.8, 10.8 (NE top) and 3.8 px, rms 5.8 px.

## Known gaps

- Fin twist pattern, W lean bar pitch, roof-unit sizes [inferred]; B1 doors not modelled.
- Below-grade faces (court, z < 0) need the viewer to show the sunken court; the AO bake and the
  renders put the ground at z -4.4 (local patch in build.py).
- The link's S face and the lean's base wall are plain because ENE covers them; they look bare
  when ENG is viewed alone.
- The pavilion's NE strip x 35..36.4 north of y -17.95 sits against ENA's S face (y -17.9).

## Entrances

Eye-level Street View (view_only, May-Jul 2026) shows the main, court and link-court doors. Positions are the OSM nodes (all access=permissive). Facades [seen sv]: court side dark green-grey glass, silver mullions, white fins, yellow penthouse band; colours/rhythm match the render. Still [inferred]: plaza link door and steps, OSM E/W doors (neighbours).

| Entrance | Position | Look |
|---|---|---|
| Main, SE pavilion S face, plaza z 0 (u 1.7..8.7) | [seen] OSM node (30.8, -27.2) entrance=main, level 1 | [seen sv Jun 2026, view_only sv_mainDoors/sv_mainClose/sv_mainS] 3 door pairs (6 leaves) with grey piers/sidelights, silver-grey frame, transom band, flat threshold (no steps), cantilevered glass box (z 4.5..13.5, 1.2 m out) as canopy, opener post E; opening ~7 m [inferred from proportions], box depth/height and recess 0.6 [inferred] |
| Pavilion W face, court level (u 1.5..3.7, z -4.4) | [seen] OSM node (25.2, -11.5), level 0 | [seen sv May 2026, sv_courtClose] glazed double door (2 leaves, light grey frame, tall lites, no steps/canopy) in the B1 glass, 0.3 m recess |
| SW link E face, court level (u 12.7..14.7) | OSM node (-19.3, -11.5), level 0, 1.8 m inside the face: snapped to the face [inferred] | [seen sv Jun 2026, sv_linkE/sv_linkE2] glazed double door (2 leaves, grey frame, glass lites) in the dark stone base |
| SW link E face, plaza level z 0 (u 2.0..4.0) | OSM node (-19.2, -22.2), level 1, snapped as above | [inferred, no photo: hidden by grass bank] glazed double door in the curtain, 8 steps down to the court (grade -1.6 estimated from the pavilion stair slope) with 2 rails |

Not modelled: OSM (44.3, -17.9) double locked door (ENA's side), (-40.6, 26.5) and (-40.7, -7.5) (END / ENE, W of ENG's W wall).
`ent_Spav` and `ent_Lplaza` render with `MK_GROUND=-0.02` and `-1.6` (the render ground is at the court). `renders/cmp_ent_Spav.jpg`: after (left) | before (right).
