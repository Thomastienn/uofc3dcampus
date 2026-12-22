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
| Google Street View, UC Geospatial photo spheres (agent-browser) | captured May 2026, published Jul 2026 (the picture says Jul 2026) | N (pano at x -5, y 45), NW (x -26, y 44), W (x -45, y 40), E (x 45, y -3) |
| Google Street View, `../../END/refs/view_only/sv_gpu_W_h90_2023-05.jpg`, `sv_gpu_W_h95_fov30_2023-05.jpg` | May 2023, the newest view of this side | W face and W entrance of the S block (pano at x -82, y -7) |
| NRCan HRDEM 1 m DSM/DTM | 2020 | all roof levels, penthouse edges, stacks, grade |
| Esri World Imagery | undated (leaf-on) | roof layout, dock canopy outline, exhaust fans (roofs lean ~0.18 m/m NE) |
| OSM way/1174097740 | current | footprint |
| UCalgary plans B2-F04 | 2020 | storey count, S block extent |

No CC0 / CC BY / CC BY-SA / PD photo of ENC exists (see `../refs/SOURCES.md`), so no
committable cmp exists; view-only cmps are in `renders/view_only/`.

## Massing (z relative to F01)

| Part | Outline | Heights |
|---|---|---|
| S block | OSM x -42.2..-1.6, y -14.1..-31.8 [plan, OSM] | B1 + F01-F04 [plan]; roof 18.8, parapet 19.4 [lidar 25.0]; glass rows every 4.35 from F01, top storey taller [seen sv_gpu_W_h90 2023-05]; underside of the glass box -0.45 on a ground storey set back 0.5 m on the N, 0.15 m on the W [seen; set-backs inferred] |
| Plant penthouse | x -22.57..-1.5, y -33.93..-19.58 [lidar shoulders, merged EN DSM]; one roof with ENB's part E of x -1.5 (no parapet on that seam); S strip stands 2.1 m out over ENG's roof (18.6) | top 26.0, roof 25.6 [lidar 32.2] |
| Exhaust stacks | two ~2.5 m fans on a plant box at x -27, y -26 / -29 [sat, lidar] | to 29.0 [lidar 35.3] |
| Middle (B1 hall) | x -21.5..8.45, y -14.1..27 [OSM]; the N wall leans back 13 degrees, foot 1.6 m N of the roof edge [seen sv_N_LT_brick 2026-07, lidar] | roof 0.5 [lidar 6.7], dark roof edge to 0.85 [seen, ~] |
| Loading-dock canopy | sawtooth W edge x -32..-21.55, y -14..29.5 [sat, lidar]; not in OSM or plans | roof -0.2 [lidar 6.0], fascia 0.65 [seen sv_NW_dock 2026-07] |
| E strip + entrance cube | x 8.45..20.2, y -8.35..8.7 [OSM] | roof 3.9 [lidar 10.1], parapet 4.4 |
| 2016 lecture theatre | x 8.45..31.8, y 8.7..37 [OSM] | roof 5.1 [lidar 11.3], parapet 5.7 |

## Faces

| Face | Content |
|---|---|
| S block N and W | Glass box: silver fins 0.3 m deep every 1.6 m; per floor a sill row, a window row, a clear strip and a spandrel row, all neutral grey-green and close in tone, thin dark joints; thin-framed opening vents in every 2nd bay [seen sv_gpu_W_h95_fov30 2023-05, sv_W_mid, sv_N_LT_brick 2026-07]. Below it a beige precast ground storey with dark-framed windows [seen sv_gpu_W_h95_fov30 2023-05, sv_NW_dock 2026-07]. W face S of y -25.1 hidden by END below 13.4 |
| S block S and E | Party walls with ENG and ENB (both as tall); flat glass [inferred] |
| Penthouse | Plain light-grey panels, louvre panel on the N face [seen N] |
| Middle N | Leaning wall: blank concrete panels, slim concrete piers between them, blue glass in rows, thin dark roof edge [seen sv_N_LT_brick, sv_N_S_curtain, sv_NW_dock 2026-07] |
| Middle W | Plain concrete under the dock canopy [inferred, not seen] |
| Dock canopy | Thin light grey metal fascia, dark underside, slim dark steel posts, enclosed concrete service strip behind [seen sv_NW_dock, sv_W_mid 2026-07]; post positions [inferred] |
| E strip E face, entrance cube | Two storeys of pale, clear grey-green glazing in dark frames, 3 double-door pairs (2 in the cube E face, 1 in the E strip E face) in wide white frames, no recess [seen sv_entE_zoom, sv_E_cube_N 2026-07] |
| Lecture theatre E and S | Flat pale green glass in rows, a darker row at the bottom, a dark head, pale blades 0.4 m deep every 1.7 m that rise over the head; below, a recessed dark-glazed ground storey on slim round columns [seen sv_E_cube_N, sv_entE_zoom 2026-07] |
| Lecture theatre N | The same glass and blades over the full width, on a set-back charcoal brick base [seen sv_N_LT_brick 2026-07] |
| Lecture theatre W | The glass wraps the first 4 m from the NW corner; the rest is plain charcoal brick [seen sv_N_LT_brick 2026-07] |
| Roofs | Light membrane with dark lichen spots [sat]; small rooftop units on the middle and the theatre [sat, lidar] |

## Known gaps

- Library glass is opaque: the lobby that shows through the E entrance glass, and the lit rooms behind the tower
  glass, are not modelled. The tints give the colour only.
- The two W photos are from May 2023; the N photos of 2026-07 show the same glass and beige base, so they still hold.
- `npm run check:ground -- ENC` reports FAIL, float 5.32 m: that is the open underside of the dock canopy, 5 m above the
  apron, as on the building. Every wall foot is at or below the drawn ground (highest -0.02 m, 2026-12-21).
- S block S and E faces, the middle's W wall and the roofs have no eye-level photo.
- Pano camera heights read ~1-2 m low against the photos; the cameras in build.py are fitted to building corners.

## Entrances

OSM nodes within 30 m (data/osm_paths.json): (20.2, 0.8) entrance=yes, access=permissive, on the glass cube's E face.
(37.1, -19.1) is ENB's E door node. Emergency node (46, -53) is far SE. No other OSM entrance on ENC.

| Entrance | Position (camera) | Look | Mark |
|---|---|---|---|
| E cube face, 2 pairs, u 1.1..3.1 and 4.0..6.0, floor -4.1 | OSM node (20.2, 0.8) (`ent_E`, `vo_sv_entE_zoom`) | 4 leaves 0.9 m, wide white frames, a middle rail in each leaf, transom line 2.5 m, no recess, canopy, steps or ramp | [seen sv_entE_zoom, sv_E_cube_N 2026-07]; leaf width [inferred from pixel scale] |
| E strip E face, 1 pair, u 1.6..3.6, floor -4.1 | left of the cube (`vo_sv_entE_zoom`) | same look | [seen sv_entE_zoom 2026-07] |
| Lecture theatre S side, 1 pair, u 11.9..13.9, floor -4.3 | on the recessed ground storey, x 21.4, y 10.2 (`vo_sv_E_cube_N`) | 2 glazed leaves, white frame, no middle rail | [seen sv_E_cube_N, sv_entE_zoom 2026-07]; floor [lidar grade] |
| S block W face, 3 single doors, u 4.85..9.0 from the NW corner, floor -4.25 | x -42.05, y -21.5 (`vo_sv_gpu_W_h95_fov30`) | 3 glazed leaves 0.92 m in white frames between dark glass, brown surround, dark brown canopy that swoops down to END | [seen sv_gpu_W_h95_fov30 2023-05: 3 leaves, a van hides their lower half]; canopy depth 2.6 m and post line [inferred] |

Not seen: a door at OSM node (37.1, -19.1) (none at the wall base in sv_E_LT_S; ENB's door anyway), a possible 2nd
lecture-theatre door at the far S end (sv_E_LT, unclear), doors of the dock and of the middle's N face.
The 3rd pair that SHOTS.md puts "on the cube's N return" is on the E strip: the pano is SE of the cube, so a N return cannot be seen.
The beige board-formed wall W of the cube is ENB's, not ENC's.
Comparisons with the photos: `renders/view_only/vo_<photo>.png`, one per photo, same view (not committed).
