# Food, shops, ATMs, recreation and student services

Research note for campusfinder. The main campus is the focus; other UCalgary campuses are covered where a
source makes it cheap (see "Other campuses").
Question: which places that people walk to are missing from the map, where does the data come from, how
precisely can each be placed, and what is missing?

Built 2026-12-02. Scripts: `scripts/places_list.py` (curated facts) and `scripts/fetch_places.py` ->
`data/places.json`. Tests: `tests/test_fetch_places.py`. The viewer searches and tags them (`viewer/src/map/places.ts`).

## Verdict

106 places: 92 on the main campus, 10 on Foothills, 4 Downtown, none on Spy Hill or at Rothney.

| Kind | Room | Point | Building | Total |
| --- | --- | --- | --- | --- |
| food | 0 | 26 | 0 | 26 |
| cafe | 0 | 12 | 2 | 14 |
| shop | 1 | 6 | 0 | 7 |
| atm (ATMs and one bank branch) | 0 | 7 | 1 | 8 |
| gym (fitness and recreation) | 5 | 6 | 3 | 14 |
| service | 20 | 8 | 7 | 35 |
| vending | 0 | 1 | 1 | 2 |
| **Total** | **26** | **66** | **14** | **106** |

- 18 places have `floorId: null` because no source states their floor.
- 5 places have `b: null` because their building has no floor plan: three outlets in Yamnuska Hall,
  the Campus Food Hub (Crowsnest Hall) and the Campus Service Centre (International House).
- Food and ATM sources print no room numbers, so those places are map points.

## How a place is positioned

- `room`: the printed room number is the `Space.label` of exactly one room in `data/<b>.json`. `x, z` is
  the room centroid through the layout transform (`build_graph.to_world`, the same as the viewer's
  `toWorld`).
- `point`: a point from the campus map or OSM, inside the OSM campus grounds (way 4814074) or inside the
  footprint of one of our buildings (the other campuses), projected with `build_layout.to_world`. A room is never inferred from a point.
- `building`: the building centre in `data/layout.json`.
- MacEwan Hall and MacEwan Student Centre are one complex. The campus map labels several food court
  stalls "MSC" where only the MH floor plan draws a space, so a point takes the building whose plan on
  that floor contains it.
- Check of the frame: the campus map's food court points fall on the small stall spaces of the MH and
  MSC floor 2 plans.

## Sources

| What | Source | URL | Date |
| --- | --- | --- | --- |
| Food, retail, service, library and recreation points | UCalgary Interactive Map, ArcGIS feature layers `Food_Services_Points`, `Retail_Services`, `University_Services_Points`, `Points_of_Interest`, `Library_Points` | <https://ucalgary-gs.maps.arcgis.com/apps/webappviewer/index.html?id=2e1817b41cb64815a50f617593aabf4e> | layers edited October 2026; `Library_Points` June 2021 |
| Food outlets, Pizza Forno, Vicky Vending | UCalgary Food Services (the page says its list may not be up to date) | <https://www.ucalgary.ca/ancillary/food-services> | read 2026-12-02 |
| ATMs on MSC/MH floor 2 | Students' Union tenants page (undated, partly outdated) | <https://su.ucalgary.ca/about/who-we-are/macewan-student-centre/tenants/> | read 2026-12-02 |
| ATM, Tim Hortons Express, Black Lounge and gym positions; campus grounds | OpenStreetMap via Overpass | <https://www.openstreetmap.org/copyright> | fetched 2026-12-02 |
| Pizza Forno position | PizzaForno location page (coordinates in its directions link) | <https://pizzaforno.com/locations/pizzaforno-calgary-ab-university-of-calgary> | read 2026-12-02 |
| Recreation rooms | UCalgary Active Living and Outdoor Centre pages | see `SOURCES` in `scripts/places_list.py` | read 2026-12-02 |
| Library and service rooms | UCalgary library, registrar, wellness, accessibility, international, career, Unicard, bookstore, success centre and food hub pages | see `SOURCES` in `scripts/places_list.py` | read 2026-12-02; the bookstore room was read from a search result of its contact page |

Google Maps and Street View were not used.

## Other campuses

Read 2026-12-02. A result outside the main campus names its campus in the subtitle
(`viewer/src/campus/sites.ts`).

| Campus | Place | Position | Source |
| --- | --- | --- | --- |
| Foothills | Good Earth Coffeehouse | point, HRIC G1 | campus map food layer; also on Food Services |
| Foothills | Medical Bookstore | point, HSC G1 | campus map; [store page](https://shop.ucalgary.ca/medical-bookstore/hours-and-contact-info) puts it in HSC |
| Foothills | Health Sciences Library | room HSC 1450 | [library page](https://library.ucalgary.ca/hsl/), campus map |
| Foothills | Main Fitness Centre | CWPH floor 01 (room 1D01 not on the raster plans) | [Active Living](https://active-living.ucalgary.ca/facilities/fitness-centres/foothills-campus-fitness-centres) |
| Foothills | HSC Fitness Centre | room HSC B821 | Active Living, as above |
| Foothills | Student Affairs and Wellness Hub | HSC G1 (G740 is only on the plans as G740B and so on) | [SAWH](https://cumming.ucalgary.ca/student-advocacy-wellness-hub) |
| Foothills | Community Pantry | HSC G1, "main level" of the atrium | [pantry page](https://cumming.ucalgary.ca/community-pantry) |
| Foothills | ATM, Information Desk, Security Office | HSC G1 | [ground floor washroom map](https://cumming.ucalgary.ca/sites/default/files/teams/7/Foothills%20Campus%20Washroom%20Map.pdf), 2024; verify |
| Downtown | Waves Coffee | point (OSM n13319974202), DTC 01 | [campus About page](https://www.ucalgary.ca/downtown-campus/about) |
| Downtown | Security Desk, Continuing Education Student Services | DTC 01 and 02 | [student resources](https://www.ucalgary.ca/downtown-campus/student-resources) |
| Downtown | Student Study Centre | room DTC 428 | student resources |

The washroom map is a schematic, so no position was read off it. Left out:

- Fresh Routes mobile grocery (HSC Mall, Wednesdays only; opening hours are not stored).
- On the Go (only on the 2024 washroom map and not on Food Services; left out on the main campus too).
- The Waves Cafe Bitcoin machine (as on the main campus), study rooms, lounges, lactation and
  multi-faith rooms, bike racks.
- The hospital's own buildings and shops, and downtown businesses outside the DTC building.
- Spy Hill: nothing sourced. The High Density Library is a storage facility and already a building; the
  Veterinary Learning Commons has no floor plan and its pages list no food or services.
- Rothney Observatory: nothing sourced. UCalgary's booking information says it provides no food or
  drinks; a gift shop appears only on a third-party listing.

Gaps: no vending machines on any of these campuses, no ATM operator at Foothills, no food besides one
café each at Foothills and Downtown.

## Conflicts and doubtful entries

| Place | Issue | Decision |
| --- | --- | --- |
| Just Chicken | On the campus map, OSM and the old SU page; not on the current food services page | left out |
| Fresh Delights | Old SU page only | left out |
| Oriental Wok, The Nest, On The Go | OSM only | left out |
| Bitcoin machine, one unnamed OSM ATM | Old SU page or OSM only, operator unclear | left out |
| Good Earth, Education Block | On the food services page only, not on the campus map or OSM | kept at building level (EDC); verify |
| Chaiiwala of London | On the food services page only; no floor or position | kept at building level (MSC, as that page groups it); a news headline places it in MacEwan Hall |
| Tim Hortons Express | OSM draws it about 3 m from Tim Hortons | kept at the OSM point; verify |
| UCalgary Bookstore | Room MSC 155 is about 22 m from the campus map's point | room used |
| Gallagher Library | Library page says ES 170, the 2021 map layer says ES 180 (no such room) | ES 170 |
| Enrolment Services | Registrar page says HNSC 220, the campus map point is in MacKimmie Tower | HNSC 220 |
| FYidoctors | The SU page and OSM call the optometrist Campus Vision | campus map name used |
| Fitness Centre | KNB 155 is only on the plans as 155A, 155B and so on | OSM point |
| Students' Union Office | MSC 251 is only on the plans as 251A and so on | campus map point |
| Volunteer Services, Campus Food Bank | MH 225Z is a corridor-kind space on the plans | room used; both share one position |
| Domino's, Starbucks, Subway in Yamnuska Hall | Residence without floor plans | map points, `b: null` |

## Left out on purpose

- The University District shops west of campus (inside the OSM grounds way, but not the main campus).
- Father David Bauer and Norma Bush Arenas (outside the OSM grounds way) and McMahon Stadium.
- Religious and political places, including the Goddess of Democracy statue and the Indigenous points
  layer. The Writing Symbols Lodge was also left out to avoid ceremonial or cultural content.
- The Q Centre is included as a student support service; remove it from `places_list.py` if it should
  not be shown.
- Student clubs, student media, the conference and concert venues, Dinos Athletics, parking ticket
  machines, post boxes, outdoor courts and fields.

## Gaps

- No public list of vending machine locations. The food services page names the operator but no spots;
  only Pizza Forno and Vicky Vending (building level, Dining Centre) are listed.
- No room numbers for any food outlet, shop (except the bookstore) or ATM.
- No floor for Chaiiwala, Good Earth (Education Block), The Landing, Vicky Vending, Pizza Forno, the
  Aquatic Centre, Jack Simpson Gym, Olympic Oval, the gymnastics centre, the TFDL library, IT Support,
  Sport Medicine or the Child Care Centre.
- No room for the Student Success Centre (TFDL floor 3) or the Bouldering Wall (KNA basement).
- Service desks inside the libraries, counselling, campus mail and printing other than Bound & Copied
  have no sourced location.
- Opening hours are not stored.
- A new outlet on the campus map is not added automatically. The script prints the names on the food,
  retail and service layers that `places_list.py` does not list.

## Credits

- University of Calgary: Interactive Campus Map, Food Services, Active Living, Outdoor Centre,
  Libraries and student service pages.
- Students' Union, University of Calgary: MacEwan Student Centre tenants.
- © OpenStreetMap contributors, ODbL.
- PizzaForno: location page.
- University of Calgary: Cumming School of Medicine, Downtown Campus and Medical Bookstore pages.
