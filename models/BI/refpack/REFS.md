# BI reference pack

Biological Sciences, University of Calgary, 507 Campus Drive NW (building 21). Completed 1972
(upper floors finished 1982). Architect D.S. Stevens & Partners.
Source: https://www.ucalgary.ca/facilities/buildings-grounds/buildings/biological-sciences.
No renovation of the exterior found in recent news; the Jul 2026 Street View matches the 2019-20
drone photos.

Marks: **[seen]** in a listed photo or Street View, **[plan]** floor plans in `plans/`,
**[lidar]** NRCan HRDEM 1 m (2020), **[sat]** Esri imagery, **[inferred]** deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973054
(51.0799086, -114.1256809). z = 0 = floor 01 = NE grade + 0.1 = 1109.89 m asl
(`data/floor_levels.json`: NE doors at grade) [lidar, seen].

## Sources and dates

| Source | Date | Faces |
|---|---|---|
| ../refs/ref1_qyd_aerial.jpg (Commons, CC BY 2.5) | ~2007, winter | SW, SE, roof (oblique from the SSW) |
| Street View, UC Geospatial pano on Campus Drive (view only) | Jul 2026 | NE frontal (camera fitted, rms ~2 px) |
| Street View, pano S of the S tower (view only) | Jul 2026 | S tower, SW face base, ST pedway |
| UCalgary drone panos DJI_0911, DJI_0961 (view only) | 2019-20 | NE, SE, NW (receding), roof |
| Esri World Imagery z20 (view only) | current | roof |
| NRCan HRDEM LiDAR (view only rasters) | 2020 | all heights |
| Floor plans 01-05, B1, B2, P1 (`data/BI.json`) | 2020 | footprint, piers, towers, penthouse |

NW face: no usable ground photo (parking lot side; no Street View pano reached it).

## Plan and placement

- Plan 03 is a clean 75.8 x 60.6 m rectangle on a grid rotated 29.55 deg (long faces NW/SE); short
  faces (NE, SW) step in 3.6 m for the last 8 m before each corner [plan, seen]. Shifted (-0.53, +0.59)
  m along/across onto OSM (old best-fit IoU shift, confirmed by the roof vs the Esri tiles) [plan, sat].
- Four stair towers, 8.7 x 4.6 m with chamfered ends, sit on the corners along the long faces and
  stand 2 m proud of them (plan P1 roof outline) [plan, seen].
- Penthouse 31.0 x 29.6 m (plan P1) [plan, lidar, sat].

## Heights (LiDAR datum 1106.69 = S-corner grade; z = datum - 3.2)

| Item | z | Mark |
|---|---|---|
| Grade S/SW/W | -3.3 | lidar |
| Grade N/NE/NW | -0.1 | lidar |
| Floors 01-05 | 0, 4.1 ... 16.4 | seen (row pitch on the fitted SV camera), lidar |
| Strip windows | floor + 0.8 to + 3.15 | seen |
| Main roof (pavers) | 23.4 (rises ~0.5 m toward the penthouse; modelled flat) | lidar |
| Coping (blank fascia ~1.1 storeys over the floor-05 windows) | 24.0 | lidar, seen |
| Pier tops | 24.4 | seen |
| Stair tower tops | 26.9 | lidar |
| Penthouse roof | 28.1 | lidar |
| Four stacks (3 x 3.4 m) | 30.6 | lidar centres, seen |

## Faces

NE face (Campus Drive) [seen, SV 2026 + drone]
- Beige board-smooth concrete; 5 rows of recessed dark strip windows (black mullions ~1.2 m) between
  ~1.9 m spandrels; deep reveals.
- Full-height piers 1.6 m wide, 0.9 m proud: single, pair, pair, single (plan bump positions match
  the SV pier tops within ~0.3 m) [plan, seen].
- Recessed corner bays (3.6 m back): one ~5 m window per floor [seen].
- Entrance: N corner bay at floor 01, glazed, with a fascia band/canopy [seen, low res]. Canopy depth
  [inferred].

SE face [seen: drone, aerial; SV mostly trees]
- 5 piers evenly at ~11 m [plan]; strip windows between them, 5 rows; a B1 row on the downhill SW half
  only (grade rises 3 m toward the E corner) [lidar, aerial; extent inferred].

SW face [seen: aerial, SV at the S tower]
- Pier rhythm like the NE face (plan positions) [plan]; 6 rows (B1 exposed) [seen, aerial].
- The pedway to Science Theatres lands here at floor 01: separate model `BR_BI_ST`, not in BI.

NW face [plan, drone receding view only]
- 5 piers as on the SE face [plan]; 5 rows over grade [inferred from the NE face, grade lidar].

Towers [seen]: solid concrete, no windows, two dome skylights each on a small curb (curb [inferred]).

Roof [seen drone, sat]
- Grey-tan concrete pavers; penthouse of dark olive ribbed metal with a light grey roof; four square
  stacks on its sides; silver duct runs off the penthouse NE side (4 parallel runs and a cross run)
  and SW side, small units. Duct routing and unit sizes are approximate [inferred]. Ducts are square
  (real ones are round). Blue steel crossover stairs not modelled.

## Known gaps

- Ground-level doors other than the NE and SE B1 entrances (S tower door, loading) not modelled.
- B1/B2 below the uphill grade not modelled separately (walls run down to z -3.4 everywhere).
- Window transoms and spandrel panel joints not modelled.

## Entrances (ak.entrance)

- NE corner bay (OSM node at u 2.8 on that face, level 1) [position from OSM; glazed bay seen in SV,
  low res]: double glazed door with sidelights and a transom, recessed 0.35 m, concrete canopy 1.4 m
  out [inferred depth]. Leaf width and frame colour [inferred].
- SE face, first bay from the S tower (OSM node at plan a -23.9, level 0) [position from OSM, look
  inferred]: double glazed door in the B1 window bay, floor at the local grade -2.8 [lidar,
  interpolated]. The render ground sits at -0.02: `ent_SE` is rendered from the .blend with the ground lowered.
- No web search (two OSM nodes, both placed). cmp: before | after `renders/ent_NE_before_after.jpg`.
