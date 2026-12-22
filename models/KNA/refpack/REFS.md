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
| W-face door (-59.5, -14.2) | Pair, brown/tan (bronze tint) frame, dark canopy, flush walk; wall around it hidden by a mesh hoarding in 2026 | [seen sv_Wnear 2026]; open curtain wall [inferred] |
| W alcove door (-78.5, 18.7), SW end door (-34.2, -58.1), OSM main node (-3.2, -82.9), NW faces | no photo | [inferred] |

Coverage per face: W, SE gym, NE gym, NE plaza, N block [seen, 2026]; NW [seen a, b]; roof [aerial Sep 2026, lidar]; SW end and courtyard [inferred].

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
| Pool wing + N office bar | Ring traced on the DSM, roof 8.3 m; annex N of it 7.0 m. Its W wall is at v = -56.1 (fascia -56.9): the strip out to the OSM line v = -58.7 is the slatted canopy, 4.75 m at the wall, 3.05 m at the eave | [lidar; aerial Sep 2026] |
| Pool hall | Monoslope roof 18.6 m at the NW end falling to 8.3 m at u = -0.5 (SE); sides lean in from the wing roof and run out at the SE end | [lidar]; shape [seen c, d; sat] |
| Red and Gold gyms | OSM ways 749349006 / 749349007, walls on the footprint, roof 10.8 m, edge 11.1 m; corner boxes 10.7 m | [osm, lidar] |
| Entrance arches | Three shallow arches, pitch 6.25 m, underside 5.6 m at the valleys and 6.95 m at the crowns, 0.3 m shell, 1.5 m past the glass | [aerial Sep 2026; lidar; seen sv_plaza2] |
| Plaza screen | Free-standing louvre screen on the roof edge, 4.9-7.0 m | [seen sv_plaza2; lidar] |
| OSM `height=27.5` | Not used | [lidar] |

## Facades and materials (archkit library), remodel of 2026-12-21

Street View captures are from May-Jul 2026 (`../refs/view_only/SHOTS.md`), the aerial is the City of Calgary one of Sep 2026.

| Item | Built as | Mark |
|---|---|---|
| Plaza arches | `cf_glass_dark` from the ground to the arch, 3 lights wide, transoms 2.4 and 4.8 m, light frames, pale jambs, cream soffit, dark edge, ends turned up; a glazed pair in the SE and the NW arch | [seen sv_plaza2 May 2026, sv_plaza Jul 2026] |
| Plaza low wing | White-grey precast with fine joints to 2.7 m, window band 2.75-3.85 m in 7 bays of 3.1 m between white piers, dark eave, flush grey door, two-tier louvre screen | [seen sv_plaza2, sv_plaza] |
| Gym corner boxes | Translucent panels (`cf_trim_white` tinted) in 2 rows, lights 1.8 m, white frames, 0.4 m past the base; clear dark glass at the outer corner, translucent for the rest, 0.6 m plinth | [seen sv26_SE_glassbox May 2026, sv_SE_g Jul 2026]; Gold NE side and its doors [seen sv26_NE_gym Jun 2026]; Red SW side [inferred] |
| Gym SE face | Grey-green ribbed metal over a 1.8 m plinth, louvred slots at v = 13.2 and 26.8, low window at v = 6.2 | [seen sv_SE_g, sv26_SE_glassbox] |
| Gym NE face | Dark ribbed wall, columns every 6.7 m, translucent clerestory, 2.4 m seamed grey fascia 0.9 m out; was brick | [seen sv26_NE_gym Jun 2026]; the two bays behind trees [inferred] |
| Gym NW face | Tan-red brick (`cf_brick_buff` tinted), seamed fascia, one clerestory light over the screen | [seen sv26_N May 2026, sv_plaza]; W of the plaza wall [inferred] |
| W face | Olive ribbed fascia 1.7 m, taupe wall in its shade, concrete piers 0.95 m every 6.3 m, slatted canopy, dark glazing with light frames over a 0.8 m sill | [seen sv_Wdoor, sv_Wnear May 2026]; S of u = 10 [inferred] |
| N block | Olive split-face brick, dark openings 0.95 x 2.7 m in pairs with a cream pier, dark brown seamed mansard 3.7-5.0 m | [seen sv26_N May 2026]; pairs other than x = 9.75 and the NW side [inferred] |
| Pool hall | Brown ribbed sides, smooth brown roof straight into the grey roof (no cream strip) | [seen sv_Wdoor; aerial Sep 2026] |
| Roofs | `cf_roof_grey`; Red gym tan gravel; light metal strip along the SE gym edge | [aerial Sep 2026] |
| Roof plant | 3 air handlers, 5 silver duct runs, plant room 6.4 m, 10 small vents | [aerial Sep 2026; lidar] |
| Courtyard, NW faces, finger end, gym SW face, wing SE face | ribbon windows, plain concrete, or the metal of the matching face | [inferred], no photo |

Two audit numbers were measured again: W piers are 6.3 m apart (not 5), box lights 1.8 m wide (not 2.4), both fitted on LiDAR heights.
Not modelled: the stair with rails beside the Red box, the bracing behind the screen, stains on the roofs.
`renders/cmp_ref1_aerial.jpg` shows the model before this remodel (the 2007 photo adds nothing to the 2026 ones).

The dinosaur statue, the bike parking and the picnic tables on the entrance plaza are their own models: `../../ART_KNA_DINO`, `../../STR_KNA_BIKES`, `../../STR_KNA_TABLES`.

The name "Dr. Roger Jackson Kinesiology Complex, Kinesiology A" with its red mark is on the glass over the SE plaza doors [seen sv_plaza2, May 2026].

## Entrances

OSM entrance nodes within 1 m of the footprint (all sit on wall vertices, so the position along the wall is [inferred]).
Built with `ak.entrance`; cameras `ent_*` in `build.py`.

| Entrance | Node | Position | Look |
|---|---|---|---|
| Plaza, SE arch | (32.2, 45.6) entrance=yes | [seen sv_plaza2 2026] middle light of the arch | Pair of glazed leaves, light frame, head 2.3 m, flush; opener post [inferred] |
| Plaza, NW arch | no node | [seen sv_plaza Jul 2026] middle light | As above |
| Gold corner box, side facing the path | no node | [seen sv26_NE_gym Jun 2026] | Glazed pair under the box |
| W face, near the S end of the storefront | (-60.0, -13.3) entrance=yes wheelchair=limited | [inferred] 1 m along the wall | Glazed pair, tan frame, transom, under the slatted canopy [seen sv_Wnear 2026] |
| SW end | (-34.2, -58.1) entrance=yes wheelchair=yes level 0 | [inferred] | As above, opener post [inferred] |
| W alcove | (-77.2, 16.6) entrance=yes wheelchair=yes | [inferred] | As above, opener post [inferred] |

Not modelled: exits (door=double, entrance=exit), private/service/emergency nodes, nodes of the STR tunnel hut and of KNB.
