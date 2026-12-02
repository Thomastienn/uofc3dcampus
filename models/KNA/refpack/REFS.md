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

Free ground-level photos of KNA still could not be found (second pass, Nov 2026): Commons
geosearch (300 m) and text search, KartaView (no imagery within 250 m), web searches for the
building, the Red/Gold gym renewal (SAHURI + Partners with Diamond Schmitt, 2015; Architizer
returns 403), the 2026 renaming and the Taylor Family Kinesiology Building. No Mapillary (needs a
key). The roof and footprint now come from Esri World Imagery (view only) and the heights from
the City of Calgary 3D Buildings dataset.

Committable (`../refs/`):

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ref1_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | Crop 460x300 at +310+640 of the 2235 px original, scaled to 768 px. High oblique from the SSE, January 2007 | Tall pool hall box (W) casting a long shadow N, one box over the pool and its S deck; gym box (E) with a brick S face; lower roofs between. Camera set by hand from the KNB fit (`models/KNB/build.py`), not fitted: too coarse for 6 sure points |

View only (`../refs/view_only/`, gitignored):

| File | Source | Licence | Face / viewpoint | Features |
|---|---|---|---|---|
| esri_kna.jpg | Esri World Imagery export, 180 x 180 m, 1200 px, EPSG:3857 | Esri, Maxar and contributors | Roof (near-vertical) | Pool hall roof (brown-grey standing seam over the pool, membrane over the S deck), shadow on its NW side; glass barrel vault at the E entrance; Red gym gravel roof, Gold gym grey membrane; roof plant and ducts between |
| vo_uc_landmarks.jpg, vo_al_sign.jpg, vo_al_bike1.jpg, vo_al_bike2.jpg | UCalgary facilities and Active Living pages | All rights reserved | E entrance plaza | Arched glass entrance (white precast arch frame), white precast one-storey wing with a dark window band and louvres, brick pier, red dinosaur statue |
| vo_news_hero.jpg | UCalgary news, Feb 2026 renaming | All rights reserved | Plaque wall, close | Mixed pink-tan-red brick (not sandstone) |
| vo_al_aquatic.jpg | Active Living aquatic centre page | All rights reserved | Pool hall, inside | Blue steel trusses, row of clerestory windows high on the long wall |
| wm_*.jpg, vo_tfkb_*, vo_cana_vert.jpg, vo_news_004.jpg, vo_news_1986aerial.jpg | Commons, UCalgary, GEC, CANA | various | Not KNA or too small | Looked at, not used |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| Roof | ref1 (coarse) | esri_kna (sharp) |
| S (pool hall, gyms) | ref1 (coarse) | 0 |
| E entrance (vault) | 0 | 5 |
| N, W, E gym faces | 0 | 0 |

## Plans (`plans/`)

Source: `data/KNA.json` (UCalgary wayfinding maps), placed by `data/layout.json`, run through
`models/_tools/extract_plans.py KNA`.

| Level | Area m² | Footprint/OSM IoU | Note |
|---|---|---|---|
| B1 | 3 784 | 0.795 | Partial basement: pool deck (50 m pool) under the W wing, plus two small plant areas |
| 01 | 10 687 | 0.948 | Full footprint. It matches OSM, so OSM is used for the footprint |
| 02 | 2 211 | 0.83 | Was misplaced by (+32.95, -0.6) m in the old layout.json; the model's F2 ring is that sheet shifted back. The fixed layout puts it about 6 m further SW (SW wall on the OSM wall); F2 not updated (pool box fitted to it) |

## Massing

Heights: City of Calgary "3D Buildings - Citywide" struct 1557095 covers the whole complex:
ground 1106.62 m (E, near the Gold gym) to 1110.07 m (SW, pool wing), rooftop maximum
1127.65 m at about (-43, 34) = the NW edge of the pool hall box. With floor 01 taken as about
1109.1 m, the pool hall roof is 18.5 m. The Esri image confirms it is the tallest volume: its
shadow on the NW lower roof is about 10 m wide (sun elevation about 53 deg gives about 13.5 m
above the 5 m base roof). Other heights are not in the dataset (one rooftop point only).

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM relation/18112238 outer ring, courtyard way/1320026143 cut out | [osm] [plan] |
| Base | 1 storey, walls 0-5.0 m, flat gravel roof | storey count [plan]; height [inferred] |
| Floor-02 wing (pool wing + N office bar) | Floor 02 outline (shifted), roof 9.5 m | footprint [plan]; height [inferred] |
| Pool hall box | 68.6 x 31.8 m on the building grid (long axis bearing 150 deg), roof 18.5 m; W and S walls 0.3 m inside the floor-02 walls | footprint [seen, Esri roof + ref1]; height [City 3D] |
| Red Gym, Gold Gym | OSM building:part ways 749349006 / 749349007, roof 10.5 m | footprint [osm, matches Esri roof]; height [inferred], S face about 10 m in ref1 (coarse) |
| Main entrance | Three glass barrel-vault bays side by side along the NE (plaza) wall, 7.5 m wide and 7.5 m deep, walls 0-3.5 m, crown 7.25 m, arched glass fronts 0.2 m proud of the OSM wall | three roofs [seen, Esri and Google aerials]; arched glass front [seen, view-only]; every bay arched at the front [inferred]; height [inferred] |
| OSM `height=27.5` | Not used. The City 3D rooftop maximum is about 18.5 m | [City 3D] |

## Materials

| Item | Tile | Mark |
|---|---|---|
| Base walls | `precast_punched_25`, `dark_band` fascia 3.8-5.0 m | white precast and dark band [seen, view-only]; window rhythm [inferred] |
| Floor-02 wing, pool hall | `brick_buff` tinted pink-tan (mixed brick, plaque photo) | [seen, view-only]; extent [inferred] |
| Pool hall clerestory | `ribbon_window` 14.2-18.0 m | [seen inside, view-only]; on all four walls [inferred] |
| Pool hall roof | `metal_seam` tinted brown-grey over the pool, `roof_membrane` over the S deck | [seen, Esri] |
| Gyms | `brick_buff` tinted tan, `ribbon_window` clerestory 6.7-9.9 m, `dark_band` cap | masonry [seen, ref1]; clerestory [inferred] from the 2015 renewal ("giant clerestory windows on the E and W elevations") |
| Gym roofs | `roof_gravel` (Red), `roof_membrane` (Gold) | [seen, Esri] |
| Entrance vaults | `curtain_clear` walls, `glass_black` arch gables, `metal_light` roofs | [seen, aerials + view-only] |
| Courtyard | `ribbon_window` walls, concrete floor | [inferred] |
| Base and wing roofs | gravel (base), membrane (floor-02 wing) | [inferred]; the Esri image shows light membrane with plant and ducts, not modelled |

Not seen at all: the N and W faces, the gym E face, roof plant (not modelled), canopies.

The dinosaur statue, the bike parking and the picnic tables on the entrance plaza are their own models: `../../ART_KNA_DINO`, `../../STR_KNA_BIKES`, `../../STR_KNA_TABLES`.
