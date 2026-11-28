# LSIH reference pack

Life Sciences Innovation Hub, University Research Park, 3655 36 St NW, Calgary. Built for Shell
Canada as the Shell Technology Centre Calgary (research labs and pilot plants, about three decades
in use). Gifted/sold to the University of Calgary in 2018, opened as the hub in summer 2019 (Innovate
Calgary). About 127 000 sq ft. The main atrium entrance is named the Shell Atrium. Architect unknown.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from the floor plans.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/33531167
(51.0846849, -114.1399851). z = 0 = floor 01.

## Photos

No free-licence photo exists that we could find, so there are no committable refs and no fitted
cameras. View-only material (gitignored, `../refs/view_only/`):

| File | Source | Licence | Face / viewpoint | Features |
|---|---|---|---|---|
| vo1_ucalgary_shell_sign.jpg | UCalgary news, 2019-06 (710968-bb-2638.jpg) | All rights reserved | Bar NE face plus the N wing; from NNE at the entrance sign, ~90 m, winter | Red-brown brick, continuous dark ribbon windows per storey, 3 storeys on the bar, deep brick parapet, dark set-back penthouse above, 2-storey N wing in front at right with a dark glazed ground storey |
| vo_aerial_esri.jpg | Esri World Imagery | Esri terms | Roof, nadir | Part layout, brick parapet along the bar's NE edge, long mechanical penthouse on the bar, light gravel roof on the S block with many vents, shadows (N wing ~13 m shadow vs ~5 m for the S block) |

`../renders/view_only/cmp_vo1.jpg` compares a hand-placed camera (55, 75, 1.7) -> (0, 5, 7), 35 mm
with vo1 (not fitted, view only).

## Plans and placement

- F01 (`plans/01.png`) is the only floor in `data/layout.json`. Its raster fits OSM well; the
  footprint is OSM way/33531167 (4 394 m2) [plan].
- F02, F03, F04 are raster screenshots not in layout.json. Their grey ghost of the full footprint
  shows they sit in a different frame from F01's fit: **scale 0.96 about the origin, then shift
  (+1.0, +3.5) m** puts the ghost onto OSM. Their dark linework, closed and clipped to OSM, gives
  `plans/upper_rings.json` (plot: `plans/upper_rings.png`): F02 2 670 m2, F03 2 065 m2, F04 645 m2.
- B1 (basement) is ignored (below ground).

## Massing

| Part | Floors | Roof z (m) | Source |
|---|---|---|---|
| S block (lab / pilot-plant wing), E strip (x > 41), S vestibule to y = -50 | 01 | 4.5 | [plan] F02 ghost only; aerial shadow short |
| N wing (Shell Atrium), W rounded lobe | 01-02 | 8.7 | [plan] F02, not on F03; [seen] vo1 (N wing 2 storeys) |
| Central NW-SE bar and E block | 01-03 | 12.9, parapet to 14.1 | [plan] F03; [seen] vo1 (3 ribbon rows) |
| Mechanical penthouse on the bar | 04 | 17.4 | [plan] F04 outline; [seen] vo1 dark band, aerial |

- Storey heights 4.5 m ground, 4.2 m upper [inferred] from the vo1 storey/parapet pixel ratio and
  lab use; parapet 1.2 m [seen vo1, approx].
- Penthouse height 4.5 m [inferred]; only its top 1-2 m shows over the parapet in vo1.

## Faces

- Bar NE face: red-brown brick, one dark ribbon window per storey (sill 1.0 m, head 2.4 m) [seen vo1].
- N wing NE / ESE faces: brick with ribbon on floor 2 [seen vo1]; dark glazed ground storey =
  Shell Atrium entrance, modelled as storefront [seen vo1, position approx].
- Bar SW face, W lobe, E block, S block, S vestibule, all SW/S/W faces: same brick and ribbon
  windows [inferred]. Loading docks / overhead doors on the S block are likely but not modelled
  [inferred, not seen].
- Roofs: gravel on the 1-storey parts [seen aerial], membrane on the 2-/3-storey parts and the
  penthouse [inferred]; lower roofs have no parapet (kept simple) [inferred].
- Penthouse walls: dark brown-grey metal, `metal_seam` tinted [seen vo1, colour approx].

## Tiles

`brick_red` (tint 0.82/0.66/0.62) for spandrels and parapet, `curtain_grey` (tint 0.55) squeezed
into the 1.4 m ribbon band, `storefront` for the atrium, `metal_seam` dark for the penthouse,
`roof_gravel`, `roof_membrane`. No dedicated dark-ribbon-in-brick tile exists; it is faked with the
three bands above.
