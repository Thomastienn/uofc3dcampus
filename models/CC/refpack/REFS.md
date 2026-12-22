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
- Flat roofs at 3.8 m. Parapet tops: NW and SE wings 4.1 m, middle part and the two S corner blocks 4.5 m [seen sv Jun
  2026: ray-cast; lidar 4.1-4.6]. The higher parapet also crosses the roof on both sides of the hip [sat 2024-08-29].
- Hip roof over the central playroom: eave rectangle 17.2 x 11.1 m centred (-4.5, 1.11), long axis A [sat 2024; lidar].
  Ridge 9.3 m, eave 5.3 m [lidar; eave seen sv]. Stucco drum under it, green gutter [seen sv].
- Entry gable: 5.0 m wide (the OSM porch is 6.2 m; its WSW side is moved in 1.2 m) [sat 2024: roof 4.7 m wide; sv
  proportions], apex 7.0 m [lidar], eave 5.2 m [slope seen sv], roof 5.4 m deep [sat, lidar]; back gable wall [inferred].
- Barrel vaults on 0.35 m curbs: NW 4.6 x 7.6 m centred (-9.49, 14.97); SE 4.8 x 9.4 m centred (6.82, -10.1); top 5.55 m
  [sat 2024, lidar].

## Remodel of 2026-12-21: what changed

Positions come from ray casting the Street View shots onto the footprint, with the camera fitted to the wall corners
(residual 0.2-0.4 deg on the S and W panos, 1.5 deg on the entrance pano). Fitted cameras: `vo_fit_*` in `build.py`.

- Roofs: dark slate hip and gable, dark green vaults and mid-grey flats became pale green-white standing seam (0.45 m), mint
  vaults and light cool grey [sv_W_h30, sv_S_h60 Jun 2026; Esri 2024-08-29].
- S wing: red door and wide window moved from the SSE end wall to the WSW wall (edge 35), where the photos show them [sv_S_h60,
  sv_S_h330 Jun 2026].
- Brick: flat red paint became pink-tan brick with courses: a 0.85 m base on the walls, full height on part of the two S
  blocks [sv_S_h60, sv_S_wing, sv_front_zoom Jun 2026].
- W windows, parapet steps, stucco joint lines, plain arch edge, lower gable: as listed below.

## Entrances

Street View refs (c) Google, Jun 2026, view-only (`refs/view_only/`, SHOTS.md); no free photo exists.

- NNW main entrance A (no OSM node): semicircular portal 2.9 m wide, top 4.55 m, plain stucco to the edge, horizontal slats
  down to 2.45 m [seen sv_front_zoom]. Dark maroon doors in a deep recess [seen]; leaf count (2 x 0.9 m), recess depth 1.2 m,
  level path [inferred]: a tree hides them. Bike rack not modelled. Camera `ent_NNW`.
- S wing door: flush dark-red leaf on edge 35, u 0.45-1.4, left of a 3-light window with top lights [seen sv_S_h60, sv_S_h330].
  Camera `ent_S`.
- W door: dark door on edge 25, u 3.4-4.3 (it was on edge 23, where the photos show a window), beside a light flat canopy
  on posts [seen sv_W_h30, sv_W_wing]; canopy depth 2.0 m [inferred]. Camera `ent_W`.
- Play-yard door: dark opening on edge 27, u 4.15-5.0, against a 2-light window, behind a garden gazebo [seen sv_W_h30]; leaf
  look [inferred].
- E door: OSM entrance node (14.9, 0.6), `{"entrance": "yes"}`, snapped to edge 4 (u 2.8 = its corner). Single 0.9 m glazed
  leaf at u 1.3-2.5 [inferred]. No pano within ~60 m on that side. Kept (OSM lists it). Camera `ent_E`.
- A path leads to the recess between the two S blocks (edge 40) [sat 2024]; no photo shows a door, so none is modelled.

## Faces

- Walls: beige stucco with thin joint lines at 3.1 m (and 2.35 m on edges 22, 23, 33), metal coping close to the stucco colour,
  brick base [seen sv Jun 2026].
- W (edges 22-31): white-framed groups of 2-3 lights under top lights, about 0.95-2.15 m, at measured positions [seen sv_W_h30,
  sv_W_wing, sv_front_zoom]. Left end of the group on edge 29 [inferred]: behind a tree.
- S blocks (edges 36, 44): deep stucco band from 2.6 m to the top, wall set back 0.27 m under it; half stucco with one
  window, half brick with a narrow window, pier at the end [seen sv_S_h60, sv_S_wing].
- N, E and the recess between the S blocks: no photo from 2020 or later. One window group per wall, brick base and joints
  carried over from the W face [inferred].

## Materials

stucco (beige), brick_buff (pink tint), trim_white (window frames, coping; tinted: standing-seam roofs and vaults), roof_white (cool grey
tint: flat roofs), glass_blue (neutral tint), mullion_silver (door frames).

## Not modelled

Playground sheds, gazebos and fences (outside the OSM footprint), wall lights, rooftop vents and mechanical units, bike rack.
