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

No free-licence photo exists that we could find (2026-11 re-search: UCalgary news, Shell, Innovate
Calgary, Calgary Economic Development, CBC, Wikimedia geosearch, KartaView, Panoramax, web search).
So there are no committable refs and no fitted cameras. Trees surround the site: KartaView passes on
the nearby roads (CC BY-SA) do not show it. All public photos are from the north / north-east.
View-only material (gitignored, `../refs/view_only/`, URLs in `../refs/SOURCES.md`):

| File | Face / viewpoint | Features |
|---|---|---|
| vo1_ucalgary_shell_sign.jpg (also vo3, vo7 same spot) | Bar NE face + N wing, from the entrance sign ~150 m NNE, winter / summer | Red-brown brick, one dark ribbon per storey, deep brick parapet, dark vertical-rib penthouse screen, N wing in front with recessed dark glazed ground storey behind square brick piers |
| vo4_uc_2645.jpg | N wing NE face frontal + bar behind at left, from the north drive ~50 m | 3 ribbon rows on the bar, N wing: brick piers / dark glazing, dark band under the floor-2 ribbon, 1.5 m brick parapet |
| vo_aerial_esri.jpg | Roof, nadir | Part layout, penthouse/mechanical well on the bar with equipment, gravel S block roof with vents |
| City of Calgary 3D Buildings (cchr-krqg, struct 1382320) | Heights | Roof max 1127.19 m at (-29.8, 17.8) = W end of the penthouse; ground 1108.80 at (-13.9, -36.5) to 1110.15 at (11.4, -37.3) along the S face |

View-only comparisons (hand-placed cameras, not fitted): `../renders/view_only/cmp_vo1.jpg`
(cam (129, 127, 1.6) -> (14, 11, 8), 60 mm) and `cmp_vo4.jpg` ((22, 82, 1.5) -> (-8, 30, 6), 24 mm).
Silhouette, storey count, ribbon rhythm and the N wing colonnade match; scale within ~10 %.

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
| N wing (Shell Atrium), W rounded lobe, E block | 01-02 | 8.7, parapet to 10.2 | [plan] F02; [seen] vo1, vo4 (N wing 2 storeys) |
| Central NW-SE bar | 01-03 | 12.9, parapet to 14.9 | [plan] F03; [seen] vo1, vo4 (3 ribbon rows) |
| Mechanical penthouse on the bar | 04 | 17.2 | [plan] F04 outline; [seen] vo1, aerial; City 3D roof max |

- Storey pitch 4.2 m upper [seen vo1: 75 px pitch]; ground 4.5 m [inferred, hidden by trees].
- Ribbon window 1.7 m tall (sill 1.0, head 2.7), brick spandrel 2.5 m [seen vo1, 30 / 45 px].
- Bar parapet 2.0 m: window head to coping 3.5 m (63 px) [seen vo1]. N wing parapet 1.5 m [seen vo4,
  ratio to its ribbon].
- Penthouse top 17.2 m = City 3D 1127.19 m minus floor 01 ~1110.0 m; vo1 shows ~1.5 m of it over the
  parapet, consistent with a ~10 m setback [seen vo1 + City 3D; floor 01 level inferred].
- Walls run 1.2 m below z = 0 (plinth) because the ground falls 1.35 m west along the S face (City 3D).

## Faces

- Bar NE face: red-brown brick, one dark ribbon window per storey [seen vo1, vo4].
- N wing ESE / NE / N faces: ground storey of dark glazing behind square brick piers (~4.5 m bays),
  dark 0.9 m beam band above it, dark band under the floor-2 ribbon [seen vo1, vo4; bay count approx,
  N face only partly seen].
- E block NE end: brick with ribbons, steps down from the bar [seen vo1, not modelled in detail].
- Bar SW face, W lobe W/SW faces, E block E face, S block, S vestibule, all S/W faces: same brick and
  ribbon windows [inferred, no photo exists]. Loading docks on the S block likely, not modelled [inferred].
- Roofs: gravel on the 1-storey parts [seen aerial], membrane on the 2-/3-storey parts and the
  penthouse [inferred]; 1-storey roofs have no parapet [inferred].
- Penthouse walls: dark vertical-rib metal screen [seen vo1]. The aerial suggests an open mechanical
  well with equipment rather than a closed box; modelled as a closed prism [inferred].

## Tiles

`brick_red` (tint 0.82/0.66/0.62) for spandrels, parapets and plinth, `curtain_grey` (tint 0.55) in the
1.7 m ribbon band, `storefront` (tint 0.6) + `brick` swatch piers + `dark_band` for the N wing
colonnade, `ribbed_metal` dark (0.3) for the penthouse screen, `roof_gravel`, `roof_membrane`. No
dedicated dark-ribbon-in-brick tile exists; it is faked with three bands.
