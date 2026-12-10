# CC reference pack

Childcare Centre (University Child Care Centre; opened September 1993 as the Imperial Oil Child
Care Building), 450 Campus Place NW, University of Calgary building 43. Architect: Goodfellow
Savill Goss Architects. Contractor: Bird Construction. One storey for children, with a small
basement mechanical room (FB1, 61 m2) that is not exposed: the City 3D Buildings ground elevations
vary by only 0.25 m across the site.

Marks used below: **[lidar]** = NRCan HRDEM 1 m DSM/DTM (2020), `lidar_heights.py CC`. **[seen]** = visible in a listed photo or the Esri roof image. **[plan]** = read
from the floor plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4976775
(51.0783533, -114.1245983). z = 0 = entry floor = ground. The building grid is rotated: axis A
points SSE (0.497, -0.868), axis BV points ENE (0.868, 0.497).

## Identity check (OSM way/4976775 is CC)

- The way is unnamed in OSM. It sits east of Biological Sciences and north of Scurfield Hall, matching
  "between Scurfield Hall and Biological Science, by the University train station" [seen, UCCCS page].
- The plan F01 outline matches it (IoU 0.930, centroid offset 0.5 m) [plan].
- The Esri roof shows fenced playgrounds with play equipment on the N, E and SE sides, and the entry
  gable at the NNW end matches the arched entry gable in both UCalgary photos [seen].

## Photos

No committable photo found (see `../refs/SOURCES.md`). View-only (re-fetched into `refs/view_only/`): `lidar.npz|lidar_heights.txt|lidar.png`, `vo_esri_sat.jpg` (roof),
`vo_fac_frontentry.jpg` (2020, NNW entry), `vo_news_hero.jpg` (1993 opening, NNW entry from the north).
View-only cmps: `../renders/view_only/cmp_vo_entry.jpg`, `../renders/view_only/cmp_vo_top.jpg`.

## Footprint and heights

- Footprint: OSM ring (46 vertices after dropping the collinear mid-porch vertex (-14.21, 22.06), 978 m2)
  [seen on Esri: roof edges follow it]. The plan outline (944 m2) misses the entry porch, so OSM is used.
- LiDAR (HRDEM 2020, datum 1106.59 m asl; ground N/NE/E +0.2, S/SE/SW/W 0.0): flat roofs 4.1 m (345 m2, coping
  included) [lidar]; 5.5 m patches (96 m2: roof units, trees, the drum edge; not modelled) [lidar]; top 9.3 m
  over the hip [lidar]. Matches the City 3D Buildings ridge 1115.79 - 1106.5 = 9.3 m [seen].
- Flat roofs at 3.8 m, teal coping band top 4.1 m [seen: photo proportions; lidar 4.1].
- Hip roof over the central playroom: eave rectangle 16.4 x 10.9 m centred (-4.88, 1.96), long axis A
  [seen: Esri]. Ridge 9.3 m [lidar]. Eave 5.0 m and the clerestory drum (3.8-5.0 m, inset 0.5 m) [inferred].
- Entry gable: porch 6.2 m wide x ~4.5 m deep [seen: OSM + Esri], apex 8.0 m, eave 4.1 m [seen: photo
  proportions], ridge along A, roof 4.6 m deep with 0.3 m overhang [inferred]; back gable wall [inferred].
- Barrel-vault skylights on 0.3 m curbs: NW 4.2 x 8.4 m centred (-9.77, 14.35); SE 4.8 x 9.0 m centred
  (5.3, -9.85); rise 0.75 x half-width [seen: Esri, rise inferred].

## Entrances

- NNW main entrance (no OSM node) [seen: UCalgary 2020 + 1993 photos]: semicircular arched portal in the gable
  front, red-brown surround 0.3 m wide, half-width 1.45 m, top 5.3 m [seen; sizes from photo proportions].
  Recessed 0.8 m: glazed double door (0.9 m leaves, 2.4 m head), storefront sidelights, fan transom glass in
  the arch, arched soffit [seen; the photo shows soffit ribs, not modelled]. Level paving, no steps [seen].
  Model: `front_wall()` + `ak.entrance(doors=2, leaf=0.9, recess=0.8)`. Camera `ent_NNW`.
- E door: OSM entrance node (14.9, 0.6), `{"entrance": "yes"}` (osm_doors.py CC; node id not looked up),
  snapped to edge 4 (u 2.8 = its corner). Single 0.9 m glazed leaf moved onto edge 4 at u 1.3-2.5 [inferred].
  Look (door, level threshold, no canopy) [inferred]. Camera `ent_E`.

## Faces

- NNW (entry): beige EIFS/stucco, teal coping band, gable with a large semicircular arched portal
  (red-brown surround, recessed glazed entry, door) [seen]. NNW walls of the NE wing: beige stucco
  with teal coping [seen].
- ENE, SSE, WSW faces: beige stucco with teal coping [inferred from the NNW face and the 1993 photo];
  strip windows (sill 0.9 m, head 2.5 m, 0.6 m margins) on every wall 5 m or longer [inferred: count and position unknown].
- Roofs: hip and gable in grey standing-seam metal [seen: Esri; the 1993 photo shows a red gable
  roof, so it was re-roofed or repainted]. Skylights pale green-grey [seen]. Flat roofs: membrane [seen].

## Materials

stucco (beige tint), trim_white (teal tint: coping, sills), glass_blue, mullion_silver, metal_silver (grey tint: hip and
gable roofs), roof_grey (membrane, skylight curbs), glass_green (vaults). The surround is stucco tinted red-brown.

## Not modelled

Playground sheds, the dark canopy/shade structure on the WSW side (outside the OSM footprint),
fences, rooftop vents and mechanical units, the louvre on the gable side wall [seen in 1993 photo].
