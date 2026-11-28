# AB reference pack

Art Building and Parkade, University of Calgary, 2975 University Way NW (opened October 1987).
A five-storey open-deck parkade (about 1 260 stalls) with the Department of Art and Art History
built on its top deck. The Art Building entrance is on parkade level 6. Architect not found.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from the floor plans in `plans/`.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4970205
(51.0754985, -114.1301478). z = 0 = parkade level 1.

## Photos

Committable (`../refs/`):

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ../refs/ref1_aerial_qyd.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | Aerial from the S, high, winter; SE face (long) and SW face (short) plus the whole roof | Cream deck spandrels with dark open bands, stair towers at the corners and SE mid face, raised Art Building roof, 2 clusters of skylight monitor bars, NE strip of open top deck |

View only (`../refs/view_only/`, gitignored):

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| vo_ucparking_aerial.jpg | https://ucalgary.ca/ancillary/parking/parking-permits/find-parking (find_parking_hero_0.jpg) | University of Calgary | All rights reserved | Aerial from the SE, summer; SE face and NE face plus the roof | White deck bands, about 5 opening rows, dark glazed stair tower at mid SE face, dark brown band of the level 6 Art Building, level 7 box with dark skylight bars on the SW part, lower level 6 roof on the NE part |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| SE (long, ~100 m) | 1 (ref1) | 1 |
| SW (short, ~70 m) | 1 (ref1, raking) | 0 |
| NE (short) | 0 | 1 |
| NW (long) | 0 | 0 |
| Roof | 1 (ref1) | 1 |

No ground-level photo with a free licence was found. Searched: Wikimedia Commons (geosearch
400 m, full text "Art Parkade", "Arts Parkade", "University of Calgary parkade"), Openverse
(Flickr + Commons; later blocked by a bot check), web search for UCalgary news, facilities,
parking and Arch Magazine pages (only interior photos), UCalgary digital collections (403).

## Levels and heights

| Level | z (m) | Source |
|---|---|---|
| Parkade levels 1-5 | 0.0-15.5, 3.1 m each | 5 decks [seen] in both aerials; 3.1 m storey [inferred] (typical parkade) |
| Level 6 deck parapet | 15.5-16.6 | [inferred] |
| Art Building level 6 | 15.5-20.5 | [plan] F06 outline; 5.0 m storey [inferred] |
| Art Building level 7 | 20.5-25.0 (+0.6 parapet) | [plan] F07 outline; 4.5 m storey [inferred] |
| Skylight monitors | 25.0-26.2 | [seen] ref1 / vo; height [inferred] |

The ground slopes around the parkade (ramps in F01); the model sits on a flat z = 0 [inferred].

## Massing

- **Parkade footprint**: OSM way/4970205 [plan] (F01-F05 plan footprints vs OSM IoU 0.96).
  Faces: per deck a 1.1 m cream spandrel over a 2.0 m dark open band [seen].
- **Stair towers**: 6 boxes about 6 x 3.2 m from F06 (corners S, E, W, N tip, mid SE, mid NW)
  [plan], aligned to the F05 stair notches. They rise 3.2 m above the deck [inferred]. Mid SE tower
  is dark glazed [seen, vo]. Corner towers cream [seen].
- **Level 6 block**: F06 main outline [plan]. The F06 sheet is placed about 18 m too far north
  (IoU 0.47, `<-- check placement`); its 6 stair boxes sit 16.5-19.5 m north of the F05 stair
  notches, so the model shifts F06 by (0, -17.8) m. After the shift the block is set back about
  14 m from the SW and NE faces, 6 m from SE and 4 m from NW, leaving open top-deck parking strips
  [seen as the NE trough in ref1]. Dark brown cladding [seen, vo].
- **Level 7 box**: F07 outline (51 x 56 m, SW part of the level 6 block) [plan], with its small
  stair bump on the SW face [plan]. Same dark brown cladding [seen, vo].
- **Roof**: 8 skylight monitor bars, 14 x 3 m, in 2 columns x 4 rows along the long axis [seen],
  exact count and spacing [inferred]. Rooftop mechanical units are omitted.

## Per face

- **SE**: deck bands, corner towers, dark mid tower [seen]; level 6 brown wall above [seen, vo].
- **SW**: deck bands [seen, ref1 raking]; level 7 box face with stair bump [plan].
- **NE**: deck bands, level 6 roof lower than the level 7 box [seen, vo].
- **NW**: deck bands and NW mid stair tower [inferred, plan only]. The pedestrian bridge leaving
  the N tip toward the NNW (grey in the plans) is not modelled.

## Trim tiles

No open-parking-deck tile in the kit: faked with stacked `dark_band` (openings) and
`cream_precast` (spandrels). No dark brown cladding tile: `neutral` tinted brown.
