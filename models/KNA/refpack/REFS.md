# KNA reference pack

Kinesiology Block A, University of Calgary (part of the Dr. Roger Jackson Kinesiology Complex,
renamed February 2026). Address KNA 121 University Court NW. The Red and Gold gyms opened in 1962.
The building also holds the aquatic centre (pool), fitness studios and Active Living offices.
Kinesiology Block B (KNB, Jack Simpson Gym) adjoins it to the NW. The Olympic Oval lies beyond KNB.

Marks used below: **[seen]** = visible in a listed photo (letters = Street View views below).
**[lidar]** = NRCan HRDEM 1 m DSM (2020). **[sat]** = Esri World Imagery. **[plan]** = floor plans
in `plans/`. **[osm]** = OpenStreetMap. **[inferred]** = deduced, not seen.

Model frame everywhere: metres, +X east, +Y north, origin = vertex-mean centroid of OSM
relation/18112238 (51.0769599, -114.1328741), z = 0 at floor 01 = 1109.08 m [lidar].
`build.py` writes rings on the building grid: u along bearing 150 deg (SE), v along bearing
60 deg (NE, the plaza side); `L(u, v)` converts.

## Photos

Committable (`../refs/`):

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ref1_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | Crop 460x300 at +310+640 of the 2235 px original, scaled to 768 px. High oblique from the SSE, January 2007 | Tall pool hall box (W) casting a long shadow N, one box over the pool and its S deck; gym box (E) with a brick S face; lower roofs between. Camera set by hand from the KNB fit (`models/KNB/build.py`), not fitted: too coarse for 6 sure points |

View only (gitignored; Street View in `.claude/model-audit/refs/kna_mth/`, never committed):

| File | Source | Licence | Face / viewpoint | Features |
|---|---|---|---|---|
| a, b | Google Street View 2026 | Google | NW entrances | Glazing 0.3-3.0 m under a dark ribbed canopy, tan precast above |
| c, d | Google Street View 2026 (c), Aug 2019 (d) | Google | W face (pool wing), from the W lot | Storefront glazing 0-3.2 m, dark sloped ribbed canopy, brown brick between grey concrete piers, tan precast fascia, steep brown-grey ribbed-metal pool hall sides and roof above |
| e, f, g | Google Street View May-Jul 2026 | Google | Gym SE face, Red gym S corner | Grey-green vertical ribbed metal over a light concrete plinth, narrow dark slots, glazed corner box (clear below, translucent above) |
| h | Google Street View 2014 | Google | Gold gym E corner | Glazed corner box |
| i | Google Street View 2026 | Google | NE plaza | White precast with a dark strip window, dark glazed screen on the wall top, arched glass entrance, brick gym N face with a dark sloped coping |
| esri_kna.jpg | Esri World Imagery export, 180 x 180 m, 1200 px, EPSG:3857 | Esri, Maxar and contributors | Roof (near-vertical) | Pool hall roof (brown-grey standing seam over the pool, membrane over the S deck), shadow on its NW side; glass barrel vault at the E entrance; Red gym gravel roof, Gold gym grey membrane; roof plant and ducts between |
| vo_uc_landmarks.jpg, vo_al_sign.jpg, vo_al_bike1.jpg, vo_al_bike2.jpg | UCalgary facilities and Active Living pages | All rights reserved | E entrance plaza | Arched glass entrance (white precast arch frame), white precast one-storey wing with a dark window band and louvres, brick pier, red dinosaur statue |
| vo_news_hero.jpg | UCalgary news, Feb 2026 renaming | All rights reserved | Plaque wall, close | Mixed pink-tan-red brick (not sandstone) |
| vo_al_aquatic.jpg | Active Living aquatic centre page | All rights reserved | Pool hall, inside | Blue steel trusses, row of clerestory windows high on the long wall |

Street View 2026 shots (view-only, `refs/view_only/`, main checkout): sv_plaza, sv_plaza2 (plaza vault door), sv_Wc, sv_Wdoor,
sv_Wnear (W door), sv_SE_g (gym SE box).

Entrances (photo review Dec 2026):

| Item | Look | Mark |
|---|---|---|
| Plaza vault door (32.2, 45.6) | One glass pair, white frame, side lites, no steps, no canopy; arch front dark-tinted panes in 3 columns (door + 2 side panes, 2.6 m) | [seen sv_plaza2 2026] |
| W-face door (-59.5, -14.2) | Pair, brown/tan (bronze tint) frame, dark canopy, flush walk; wall around it hidden by a mesh hoarding in 2026 | [seen sv_Wnear 2026]; open curtain wall [inferred] |
| W alcove door (-78.5, 18.7), SW end door (-34.2, -58.1), OSM main node (-3.2, -82.9), NW faces | no photo | [inferred] |
| Gym SE glass box | grey-green ribbed metal, 1.8 m plinth, clear + translucent panes | [seen sv_SE_g 2026]; stair with rails beside it not modelled (position unknown) |
| W face walls | brick, grey piers, tan fascia, brown-grey ribbed roof, grey-glass band | [seen sv_Wc, sv_Wdoor 2026] |
| Plaza wall | white panel wall, dark strips, louvred screen above | [seen sv_plaza, sv_plaza2 2026] |

Coverage per face: W, NW, SE gym, NE plaza [seen]; roof [sat, lidar]; N gym and courtyard [inferred].

## Plans (`plans/`)

Source: `data/KNA.json` (UCalgary wayfinding maps), placed by `data/layout.json`, run through
`models/_tools/extract_plans.py KNA`.

| Level | Area m² | Footprint/OSM IoU | Note |
|---|---|---|---|
| B1 | 3 784 | 0.795 | Partial basement: pool deck (50 m pool) under the W wing, plus two small plant areas |
| 01 | 10 687 | 0.948 | Full footprint. It matches OSM, so OSM is used for the footprint |
| 02 | 2 211 | 0.83 | Was misplaced by (+32.95, -0.6) m in the old layout.json; the model's F2 ring is that sheet shifted back. The fixed layout puts it about 6 m further SW (SW wall on the OSM wall); F2 not updated (pool box fitted to it) |

## Massing (all heights [lidar], DSM minus floor 01)

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM relation/18112238 outer ring, courtyard way/1320026143 cut out; the stair hut off the SW finger is `STR_OUTDOOR_W` | [osm] |
| Base | 0-4.9 m, flat roof | [lidar] |
| Pool wing + N office bar | Ring traced on the DSM, roof 8.3 m; annex N of it 7.0 m | [lidar] |
| Pool hall | Monoslope roof 18.6 m at the NW end falling to 8.3 m at u = -0.5 (SE); sides lean in from the wing roof and run out at the SE end | [lidar]; shape [seen c, d; sat] |
| Red and Gold gyms | OSM ways 749349006 / 749349007, roof 10.8 m | [osm, lidar] |
| Entrance vaults | Three glass barrel vaults, 7.5 m wide, walls 3.5 m, crown 7.25 m | [sat, lidar, seen i] |
| Plaza screen | Dark glazed screen on the plaza wall, 6.4 m at the wall, its roof sloping 2 m back | [seen i, lidar] |
| OSM `height=27.5` | Not used | [lidar] |

## Materials (archkit library)

| Item | Material | Mark |
|---|---|---|
| W face | `cf_glass_clear` storefront, `cf_ribbed_silver` dark canopy, `cf_brick_brown`, grey `cf_precast_cream` piers, tan precast fascia | [seen c, d] |
| Pool hall sides and roof | `cf_ribbed_silver` tinted brown-grey; light strip at the SE end | [seen c, d; sat] |
| Gym SE and SW faces | `cf_ribbed_silver` tinted grey-green over a grey plinth; slot spacing [inferred]; SW face [inferred] | [seen e, f, g] |
| Gym N and NW faces | `cf_brick_brown`, dark ribbed coping | [seen i]; NW [inferred] |
| Glass corner boxes | `cf_glass_clear` 0-3.6 m, `cf_glass_skylight` above | [seen g, h] |
| Plaza wall | white `cf_precast_cream`, strip window 1.0-2.5 m | [seen i] |
| Other base and wing walls, courtyard | tan precast, strip window in the courtyard | [inferred] |
| Roofs | `cf_roof_grey`, Red gym darker | [sat] |

Not modelled: roof plant, the dark louvre detail inside the screen, the 6.3 m raised roof behind
the plaza wall (u -17..3, v 26..42, [lidar] only).

The dinosaur statue, the bike parking and the picnic tables on the entrance plaza are their own models: `../../ART_KNA_DINO`, `../../STR_KNA_BIKES`, `../../STR_KNA_TABLES`.

## Entrances

OSM entrance nodes within 1 m of the footprint (all sit on wall vertices, so the position along the wall is [inferred]).
Built with `ak.entrance`; cameras `ent_*` in `build.py`.

| Entrance | Node | Position | Look |
|---|---|---|---|
| Plaza, front of the SE glass vault | (32.2, 45.6) entrance=yes | [seen i] arched glass front; door bay centred [inferred] | Pair of glazed leaves with transom, recess 0.3, white jambs, opener post [inferred] |
| W face, near the S end of the storefront | (-60.0, -13.3) entrance=yes wheelchair=limited | [inferred] 1 m along the wall | Glazed pair, transom, under the dark ribbed canopy [seen c, d] |
| SW end | (-34.2, -58.1) entrance=yes wheelchair=yes level 0 | [inferred] | As above, opener post [inferred] |
| W alcove | (-77.2, 16.6) entrance=yes wheelchair=yes | [inferred] | As above, opener post [inferred] |

Not modelled: exits (door=double, entrance=exit), private/service/emergency nodes, nodes of the STR tunnel hut and of KNB.
