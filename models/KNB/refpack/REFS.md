# KNB reference pack

Kinesiology Block B, University of Calgary (part of the Dr. Roger Jackson Kinesiology
Complex, 2500 University Drive NW). Built about 1986-88 together with the attached Olympic
Oval (OSM way/4976471, SW of KNB). Holds the fitness centre, the Jack Simpson Gymnasium and a
gym hall with a running track on level 2. The N wing got a two-storey vertical expansion
(new levels 3 and 4 over the existing roof deck) around 2015-16; contractor CANA.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from `plans/`. **[inferred]** =
deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/816331036
(51.0781185, -114.1337018).

## Photos

Committable (`../refs/`, see `../refs/SOURCES.md`):

| File | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|
| ref1_badger_n.jpg | James Badger (Flickr) | CC BY 2.0 | N wing, probably its NW/N face, from the N at ground, ~80-120 m, May 2015. Identification from the CANA crane photo (same beige banded building) [inferred] | Dark recessed glazed ground storey under a solid beige precast band; steel frame of the vertical expansion on the roof |
| ref2_qyd_aerial_crop.jpg | Qyd (Commons) | CC BY 2.5 | Roof, high oblique aerial from the SSE, winter, ~1.5 km. Which roofs are KNB is read from the OSM neighbours (Oval at left, KNA in front) [inferred] | Flat light roofs at 3-4 levels, tall block with penthouse at the NE, large low blocks |

View only (`../refs/view_only/`, gitignored, never commit):

| File | Source | Licence | Features |
|---|---|---|---|
| vo_cana_crane.jpg | https://cana.ca/news-details/University-of-Calgary-Kinesiology-Vertical-Expansion (galleries/3-0011.jpg) | All rights reserved | N wing during the vertical expansion: cream precast horizontal bands with dark ribbon windows, 3 storeys plus roof box |
| vo_ucalgary_1986_aerial.jpg | https://ucalgary.ca/news/newly-dubbed-dr-roger-jackson-kinesiology-complex-honours-legacy-visionary (1986 April aerial) | All rights reserved | KNB steel frame under construction next to the Oval arches; low large-span blocks |
| vo_ucalgary_dino.jpg | https://ucalgary.ca/facilities/buildings-grounds/buildings/kinesiology-complex (Landmarks_011A6462_F.jpg) | All rights reserved | Ground-level glazing and brick near the complex entrance (which block is unclear) |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| N wing N/NW | 1 (ref1, identification inferred) | 1 (CANA) |
| N wing NE, E podium, SE strip | 0 | 0 |
| S lobe, SW (Oval side), W | 0 | 0 |
| Roof | 1 (ref2, coarse) | 1 (1986 aerial) |

Searched: Commons (geosearch 250/600 m, categories University of Calgary, Buildings of the
University of Calgary, Olympic Oval, full-text), Flickr (text and geo search, all licences),
UCalgary facilities, kinesiology and news pages, CANA, Architizer, web search. Openverse
returned a Cloudflare challenge (not used). Free photos of KNB are scarce: Commons and Flickr
hold almost only the Oval and interiors.

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py KNB`. Plan footprint vs OSM IoU 0.94 on every
floor, centroid offset about (-0.4, 0.8) m: placement is good.

| Level | Area m² | Outline [plan] | z used (m) |
|---|---|---|---|
| B1 | 6228 | basement, not modelled | -4.5-0 |
| 01 | 9516 | whole OSM footprint (grey gym areas inside OSM are double-height spaces) | 0-4.5 |
| 02 | 7131 | podium over most of the footprint; a 2091 m² hole is the void inside the running track; S lobe and some gyms have no level 2 | 4.5-9.0 |
| 03 | 2781 | N wing (14 pts) and a 6-8 m wide office strip along the SE side of the gym hall | 9.0-13.0 |
| 04 | 860 | N wing: main block plus a thin NW block | 13.0-17.0 |

## Massing used in build.py

- Ground storey on the OSM ring 0-4.5 m, `ribbon_window` beige [plan footprint; tile inferred].
- Level 2 on the F02 exterior (holes ignored), 4.5-9.0 m, `precast_punched_25` beige [plan; tile inferred].
- Gym hall / fieldhouse over the track: rectangle 97 x 50.5 m at 29.7 deg, blank cream walls to 14.5 m [inferred height].
- F03 polygons to 13.0 m, F04 polygons to 17.0 m, `ribbon_window` [plan; heights inferred, about 4.0-4.5 m storeys, ref1].
- Mechanical penthouse 16 x 9 x 3.1 m on the N wing, louvres [inferred; ref2 shows a roof box there].
- Parapets 0.6 m, cream with grey cap; roofs gravel (low) and membrane (high) [inferred].

[inferred] items to check if better photos appear: all heights (no storey count read
directly except the N wing's 2015 state), the fieldhouse height and outline, the cladding of
the 2016 levels 3-4, every face except the N wing, and which roofs in ref2 are KNB.
