# ENC reference pack

Engineering Block C (ENC), Schulich School of Engineering, University of Calgary. One of the
original engineering blocks (A-D built 1964-68). Renewed with the CNRL Engineering Complex
(Diamond Schmitt + Gibbs Gage, opened 2016): the S block is now clad in a full-height curtain
wall and a lecture theatre was added at the NE corner.

Marks: **[seen]** = visible in a Street View photo sphere (all view only, `refs/view_only/`),
**[lidar]** = NRCan HRDEM 1 m DSM/DTM (2020), **[sat]** = Esri World Imagery, **[plan]** =
`plans/`, **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/1174097740
(51.0808702, -114.1317785). **z = 0 is floor 01** = 6.2 m above the 1109.3 m terrain datum
(`data/floor_levels.json`, which the viewer uses), as for ENA, ENB, END, ENG. Grade is far
lower: z -6.2 on the N lawn, z -4.3 on the S, E and W [lidar]. B1 is at grade on the S/E/W,
B2 opens to the N lawn. Heights below are LiDAR levels minus 6.2.

## Sources (dates)

| Source | Date | Shows |
|---|---|---|
| Google Street View, UC Geospatial photo spheres (agent-browser) | captured May 2026, published Jul 2026 | N (pano at x -5, y 45), NW (x -26, y 44), W (x -45, y 40), E (x 45, y -3) |
| NRCan HRDEM 1 m DSM/DTM | 2020 | all roof levels, penthouse edges, stacks, grade |
| Esri World Imagery | undated (leaf-on) | roof layout, dock canopy outline, exhaust fans (roofs lean ~0.18 m/m NE) |
| OSM way/1174097740 | current | footprint |
| UCalgary plans B2-F04 | 2020 | storey count, S block extent |

No CC0 / CC BY / CC BY-SA / PD photo of ENC exists (see `../refs/SOURCES.md`), so no
committable cmp exists; view-only cmps are in `renders/view_only/`.

## Massing (z relative to F01)

| Part | Outline | Heights |
|---|---|---|
| S block | OSM x -42.2..-1.6, y -14.1..-31.8 [plan, OSM] | B1 + F01-F04 [plan]; roof 18.8, parapet 19.4 [lidar 25.0]; storeys 4.7 [inferred: roof / 4] |
| Plant penthouse | x -22.57..-1.5, y -33.93..-19.58 [lidar shoulders, merged EN DSM]; one roof with ENB's part E of x -1.5 (no parapet on that seam); S strip stands 2.1 m out over ENG's roof (18.6) | top 26.0, roof 25.6 [lidar 32.2] |
| Exhaust stacks | two ~2.5 m fans on a plant box at x -27, y -26 / -29 [sat, lidar] | to 29.0 [lidar 35.3] |
| Middle (B1 hall) | x -21.5..8.45, y -14.1..27 [OSM] | roof 0.5 [lidar 6.7], fascia to 1.2 [inferred] |
| Loading-dock canopy | sawtooth W edge x -32..-21.55, y -14..29.5 [sat, lidar]; not in OSM or plans | roof -0.2 [lidar 6.0] |
| E strip + entrance cube | x 8.45..20.2, y -8.35..8.7 [OSM] | roof 3.9 [lidar 10.1], parapet 4.4 |
| 2016 lecture theatre | x 8.45..31.8, y 8.7..37 [OSM] | roof 5.1 [lidar 11.3], parapet 5.7 |

## Faces

| Face | Content |
|---|---|
| S block N and W | Curtain wall, silver mullion fins ~1.6 m, grey spandrel band at each floor, small dark vent panes [seen N, NW, W]; from grade W of the middle, above the middle roof E of it. W face below 13.4 hidden by END |
| S block S and E | Party walls with ENG and ENB (both as tall); flat glass [inferred] |
| Penthouse | Plain light-grey panels, louvre panel on the N face [seen N] |
| Middle N and W | Broad concrete piers, thin concrete fins, deep-set dark glazing, concrete fascia [seen N, NW]. Fins in the photo are angled; modelled straight |
| Dock canopy | Thick concrete slab on columns, service wall behind [seen NW]; columns [inferred] |
| E strip E face, entrance cube | Two storeys of clear glazing in dark frames, doors in the cube's E face [seen E] |
| Lecture theatre E and S | Glass panels angled in plan between silver fins, over a recessed dark-glazed ground storey on columns [seen E] |
| Lecture theatre N | Charcoal brick base; fin skin on the E ~3/4, brick full height at the W end [seen N] |
| Lecture theatre W | Charcoal brick, a tall glazed slot near the NW corner [seen N; position inferred] |
| Roofs | Light membrane with dark lichen spots [sat]; small rooftop units on the middle and the theatre [sat, lidar] |

## Known gaps

- The old pass (precast punched S block, penthouse at x -30) predated or misread the 2016
  re-cladding; LiDAR and 2026 photos replace it.
- Storey lines on the curtain wall are evenly split [inferred]; the photo shows ~5 rows from grade.
- Pano camera heights read ~1-2 m low against the photos (Street View altitude uncertainty).

## Entrances

OSM nodes within 30 m (data/osm_paths.json): (20.2, 0.8) entrance=yes, access=permissive, on the glass cube's E face.
(37.1, -19.1) is ENB's E door node. Emergency node (46, -53) is far SE. No other OSM entrance on ENC; other doors
(N plaza, B1 hall, dock) have no refs in the worktree and are not modelled.

| Entrance (camera `ent_E`) | Position | Look | Mark |
|---|---|---|---|
| E cube face, u 1.4..5.4 (y -1.1..2.9), floor -4.1 | OSM node + [seen SV E] doors in the cube's E face | 4 leaves 0.9 m, sidelights, transom, dark frames, 0.3 m recess, no steps | position [seen]; leaf count, frame, recess [inferred] |
