# Food, shops, ATMs, recreation and student services

Research note for campusfinder (UCalgary main campus only).
Question: which places that people walk to are missing from the map, where does the data come from, how
precisely can each be placed, and what is missing?

Built 2026-12-02. Scripts: `scripts/places_list.py` (curated facts) and `scripts/fetch_places.py` ->
`data/places.json`. Tests: `tests/test_fetch_places.py`. The viewer searches and tags them (`viewer/src/map/places.ts`).

## Verdict

130 places.

| Kind | Room | Point | Building | Total |
| --- | --- | --- | --- | --- |
| food | 0 | 26 | 0 | 26 |
| cafe | 0 | 10 | 3 | 13 |
| shop | 3 | 3 | 0 | 6 |
| atm (ATMs and one bank branch) | 0 | 8 | 0 | 8 |
| gym (fitness and recreation) | 17 | 3 | 0 | 20 |
| service (including lounges, study and eating areas) | 41 | 12 | 1 | 54 |
| vending | 0 | 1 | 2 | 3 |
| **Total** | **61** | **63** | **6** | **130** |

- 111 places have a floor and a room or point, so they get an indoor fit-out.
- 18 places have `floorId: null`; "Without a floor or a spot" below says why for each.
- 8 places have `b: null`: five in residences without a floor plan (three outlets in Yamnuska Hall, the
  Campus Food Hub in Crowsnest Hall, the Campus Service Centre in International House) and three outdoor
  bike repair stands.
- Food and ATM sources print no room numbers, so those places are map points.

## How a place is positioned

- `room`: the printed room number is the `Space.label` of exactly one room in `data/<b>.json`. `x, z` is
  the room centroid through the layout transform (`build_graph.to_world`, the same as the viewer's
  `toWorld`).
- `point`: a point from the campus map or OSM, inside the OSM campus grounds (way 4814074), projected
  with `build_layout.to_world`. A room is never inferred from a point.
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
| Gym, studio and pool rooms and floors, Sport Medicine floor | Active Living / Kinesiology floor maps (undated PDFs, main and lower floor) | <https://active-living.ucalgary.ca/sites/default/files/teams/1/Active%20Living%20Basement%20Floor.pdf> | read 2026-12-02 |
| Bookstore, Stör, pharmacy, IT Support, Ombuds and legal clinic rooms | UCalgary Welcome Centre resources | <https://www.ucalgary.ca/student-services/welcome-centre/resources> | read 2026-12-02 |
| Lounges, reading rooms, study and eating areas | UCalgary Interactive Map, `Study_Spaces` feature layer (306 rooms) | <https://services5.arcgis.com/oegdSE8JU1e7fUHu/arcgis/rest/services/Study_Spaces/FeatureServer> | read 2026-12-02 |
| Taylor Family Digital Library floor ("1st Floor Service Desk") | UCalgary Libraries hours | <https://library.ucalgary.ca/hours/> | read 2026-12-02 |
| The Landing floor | UCalgary News, The ABCs of UCalgary | <https://news.ucalgary.ca/news/abcs-ucalgary> | read 2026-12-02 |
| Good Earth in the Kinesiology Complex | Good Earth Coffeehouse location page | <https://goodearthcoffeehouse.com/location/uofc-kinesiology/> | read 2026-12-02 |
| connectFirst ATM, Bike Root, bike repair stands, parcel locker | OpenStreetMap via Overpass | <https://www.openstreetmap.org/copyright> | fetched 2026-12-02 |
| Library and service rooms | UCalgary library, registrar, wellness, accessibility, international, career, Unicard, success centre and food hub pages | see `SOURCES` in `scripts/places_list.py` | read 2026-12-02 |

Google Maps and Street View were not used.

## Conflicts and doubtful entries

| Place | Issue | Decision |
| --- | --- | --- |
| Just Chicken | On the campus map, OSM and the old SU page; not on the current food services page | left out |
| Fresh Delights | Old SU page only | left out |
| Oriental Wok, The Nest, On The Go | OSM only | left out |
| Bitcoin machine, one unnamed OSM ATM | Old SU page or OSM only, operator unclear | left out |
| Good Earth, Education Block | On the food services and Good Earth pages, not on the campus map or OSM. A 2025 company release says "Education Tower" (EDT); no source gives a floor | kept at building level (EDC); verify |
| Good Earth, Kinesiology | Company page says "within the Kinesiology Complex", near the Jack Simpson Gym; no room or floor | building level (KNB) |
| Brewz & Blendz, KNA 101 | Drawn on the undated Active Living floor map; the current food services page lists Brew & Blendz in Murray Fraser Hall only | left out |
| Bouldering Wall | The lower-floor map draws it without a number; its shape and place (long room off the corridor, stair at the far end, north of KNA 17 and KNA 13) match plan room KNA 62 | KNA 62; verify |
| Aquatic Centre | The floor map draws the pool on the main floor without a number | floor 01, OSM point |
| The Landing | UCalgary News says "second floor", a residence guide (seen only as a search result) says "upper level"; the plan's DC/F02 is a single void (200V) over DC/F01, and OSM tags level 1 | DC floor 01, campus map point |
| Gymnastics Centre | 2019 floor maps say KNB 70, the current maps and the plans' room sizes say KNB 92; KNB 70 is now the Movement Studio | KNB 92 |
| Chaiiwala of London | On the food services page only; no floor or position | kept at building level (MSC, as that page groups it); a news headline places it in MacEwan Hall |
| Tim Hortons Express | OSM draws it about 3 m from Tim Hortons | kept at the OSM point; verify |
| UCalgary Bookstore | Welcome Centre page says MSC 170, which contains the campus map's point; the bookstore contact page (read earlier from a search result) said MSC 155, about 15 m away | MSC 170 |
| Outdoor Centre | Kinesiology "finding us" page says KNB 180, the floor maps and Active Living say KNB 185 | KNB 185 |
| Gallagher Library | Library page says ES 170, the 2021 map layer says ES 180 (no such room) | ES 170 |
| Enrolment Services | Registrar page says HNSC 220, the campus map point is in MacKimmie Tower | HNSC 220 |
| FYidoctors | The SU page and OSM call the optometrist Campus Vision | campus map name used |
| Fitness Centre | KNB 155 is only on the plans as 155A, 155B and so on | OSM point |
| Students' Union Office | MSC 251 is only on the plans as 251A and so on | campus map point |
| Volunteer Services, Campus Food Bank | MH 225Z is a corridor-kind space on the plans | room used; both share one position |
| Domino's, Starbucks, Subway in Yamnuska Hall | Residence without floor plans | map points, `b: null` |

## Left out on purpose

- Foothills, Spy Hill and downtown entries; the University District shops west of campus (inside the OSM
  grounds way, but not the main campus).
- Father David Bauer and Norma Bush Arenas (outside the OSM grounds way) and McMahon Stadium.
- Religious and political places, including the Goddess of Democracy statue, the Faith and Spirituality
  Centre and the Indigenous points layer. The Writing Symbols Lodge was also left out to avoid ceremonial
  or cultural content, and the Women's Resource Centre (MSC 482), Sexual and Gender-Based Violence Support
  (MSC 488) and the equity office (AD 116) to stay clear of sensitive topics.
- Most of the Study Spaces layer: hallway seating, classrooms, computer labs, bookable and breakout rooms,
  and rooms restricted to one faculty. Large or named areas open to all students are listed.
- The Q Centre is included as a student support service; remove it from `places_list.py` if it should
  not be shown.
- Student clubs, student media, the conference and concert venues, Dinos Athletics, parking ticket
  machines, post boxes, outdoor courts and fields.

## Without a floor or a spot

| Place | What is missing | Why |
| --- | --- | --- |
| Domino's, Starbucks, Subway (Yamnuska Hall), Campus Food Hub (Crowsnest Hall), Campus Service Centre (International House) | floor | the residence has no floor plan |
| Chaiiwala of London | floor and spot | food services page gives neither; a Daily Hive article refused the fetch (403) and its search summary says only "inside MacEwan Hall" |
| Good Earth (Education Block, Kinesiology) | floor and spot | no page states them |
| Vicky Vending, Food Lockers (Dining Centre) | floor and spot | the food services page names the building only |
| Pizza Forno | floor | neither the operator nor food services says whether or where it is indoors |
| Olympic Oval | floor | the place is the whole building; the ice, desk and stands are on different levels and no source places an entrance desk |
| University Child Care Centre | floor | the child care and facilities pages give no floor |
| The Bike Root, parcel locker, bike repair stands | floor | OSM has a point without a level |
| Student Success Centre | spot (floor 03 known) | no room or point for the front desk; TFDL 355D is a separate quiet room |

## Gaps

- No public list of vending machine locations. The food services page names the operator but no spots.
- No room numbers for any food outlet or ATM.
- Service desks inside the libraries, counselling, campus mail and printing other than Bound & Copied
  have no sourced location.
- Opening hours are not stored.
- The fit-outs are chosen by kind and name (`viewer/src/interior/placeProps.ts`), so lounges, study and
  eating areas get a service desk with a sign, and the Aquatic Centre gets one inside the pool hall.
- A new outlet on the campus map is not added automatically. The script prints the names on the food,
  retail and service layers that `places_list.py` does not list.

## Credits

- University of Calgary: Interactive Campus Map (including Study Spaces), Food Services, Active Living and
  Kinesiology (floor maps), Outdoor Centre, Libraries, UCalgary News, Welcome Centre and student service pages.
- Good Earth Coffeehouse: location page.
- Students' Union, University of Calgary: MacEwan Student Centre tenants.
- © OpenStreetMap contributors, ODbL.
- PizzaForno: location page.
