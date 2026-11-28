# KNA reference pack

Kinesiology Block A, University of Calgary (part of the Dr. Roger Jackson Kinesiology Complex,
renamed February 2026). Address KNA 121 University Court NW. The Red and Gold gyms opened in 1962.
The building also holds the aquatic centre (pool), fitness studios and Active Living offices.
Kinesiology Block B (KNB, Jack Simpson Gym) adjoins it to the NW. The Olympic Oval lies beyond KNB.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[osm]** = from OpenStreetMap. **[inferred]** = deduced, not seen.

Model frame everywhere: metres, +X east, +Y north, origin = vertex-mean centroid of OSM
relation/18112238 (51.0769599, -114.1328741), z = 0 at floor 01.

## Photos

Free ground-level photos of KNA could not be found. Commons has no KNA photo (text search, the
UCalgary building categories, and a 400 m geosearch). Openverse returned HTTP 429 for every query
in this session, so Flickr CC photos were not searched. Architizer (Red and Gold Gym renewal)
returns 403.

Committable (`../refs/`):

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ref1_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | Oblique aerial of the west campus (January 2007), with the Olympic Oval at the left. KNA is small and low resolution | Flat roofs, gym boxes about twice the base height, tan-brown masonry on the gym walls. Which box is which is not certain |

View only (`../refs/view_only/`, gitignored):

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| vo_ucalgary_landmarks.jpg | UCalgary facilities, Kinesiology Complex page (hero) | University of Calgary | All rights reserved | Entrance with the red T-rex sculpture, close | Low white wall with a high window band, glass curtain wall, a pink-tan masonry block behind |
| vo_activeliving_sign.jpg | active-living.ucalgary.ca maps page | University of Calgary | All rights reserved | KNA entrance plaza with the sign | Light wall panels, glazed entrance, masonry pier |
| vo_activeliving_bike1.jpg | same page | University of Calgary | All rights reserved | Lawn toward the Olympic Oval | Not KNA (Oval roof); context only |
| vo_activeliving_bike2.jpg | same page | University of Calgary | All rights reserved | Entrance with bike racks | Two-storey glazed entrance, white precast, dark window band above |
| vo_ucalgary_news_plaque.jpg | UCalgary news, Feb 2026 renaming | University of Calgary | All rights reserved | Plaque on a wall, close | Paskapoo-style sandstone ashlar cladding |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| E / SE (gyms) | ref1 (aerial, coarse) | 0 |
| Entrance (side not certain, probably E) | 0 | 3 |
| N, W, S | 0 | 0 |
| Roof | ref1 (coarse) | 0 |

No camera was fitted. ref1 is too coarse to pick 6 sure points on KNA, so there is no cmp image.

## Plans (`plans/`)

Source: `data/KNA.json` (UCalgary wayfinding maps), placed by `data/layout.json`, run through
`models/_tools/extract_plans.py KNA`.

| Level | Area m² | Footprint/OSM IoU | Note |
|---|---|---|---|
| B1 | 3 784 | 0.795 | Partial basement: pool deck (50 m pool) under the W wing, plus two small plant areas |
| 01 | 10 687 | 0.948 | Full footprint. It matches OSM, so OSM is used for the footprint |
| 02 | 2 211 | 0.426 | **Misplaced**: offset (+32.95, -0.6) m from its own footprint. Shifted back by (-32.95, +0.6) m, it lines up with the B1 pool wing (same SW wall and column rhythm) |

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM relation/18112238 outer ring, with courtyard way/1320026143 cut out (about 25 x 14 m, N part) | [osm] [plan] |
| Base | 1 storey, walls 0-5.0 m, flat gravel roof | storey count [plan]; height [inferred] |
| Pool hall + N office bar | Floor 02 outline (shifted), 2 storeys, roof 9.5 m | footprint [plan]; height [inferred] |
| Red Gym, Gold Gym | OSM building:part ways 749349006 and 749349007, roof 10.5 m | footprint [osm]; height [inferred], about twice the base in ref1 |
| OSM `height=27.5` | Not used. Nothing in the plans or photos supports a 27.5 m volume | [inferred] |

## Materials

| Item | Tile | Mark |
|---|---|---|
| Base walls | `precast_punched_25` (light precast), `dark_band` fascia 3.8-5.0 m | white wall and dark band [seen, view-only]; window rhythm [inferred] |
| Pool hall / N bar | `brick_buff` tinted pink-tan, standing in for sandstone (no sandstone tile in the kit) | [inferred] from vo_ucalgary_news_plaque and vo_ucalgary_landmarks |
| Gyms | `brick_buff` tinted tan, `ribbon_window` clerestory 6.7-9.9 m, `dark_band` cap | masonry colour [seen, ref1]; clerestory [inferred] from the renewal note ("exterior walls altered to enhance lighting") |
| Courtyard | `ribbon_window` walls, concrete floor | [inferred] |
| Main entrance | 18 m `storefront` at mid-length of the longest E-facing base wall | location [inferred] (University Court side); glazing [seen, view-only] |
| Roofs | gravel (base), membrane (tall boxes) | [inferred] |

Not seen at all: the N, W and S faces, all roof equipment, and the canopies.
