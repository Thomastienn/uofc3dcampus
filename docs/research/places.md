# Food, shops, ATMs, recreation and student services

Research note for campusfinder. The main campus is the focus; other UCalgary campuses are covered where a
source makes it cheap (see "Other campuses").
Question: which places that people walk to are missing from the map, where does the data come from, how
precisely can each be placed, and what is missing?

Built 2026-12-02. Scripts: `scripts/places_list.py` (curated facts) and `scripts/fetch_places.py` ->
`data/places.json`. Tests: `tests/test_fetch_places.py`. The viewer searches and tags them (`viewer/src/map/places/places.ts`).

## Verdict

144 places across the main, Foothills and Downtown campuses.

| Kind | Room | Point | Building | Total |
| --- | --- | --- | --- | --- |
| food | 0 | 26 | 0 | 26 |
| cafe | 0 | 12 | 3 | 15 |
| shop | 3 | 4 | 0 | 7 |
| atm (ATMs and one bank branch) | 0 | 8 | 1 | 9 |
| gym (fitness and recreation) | 18 | 3 | 1 | 22 |
| service (including lounges, study and eating areas) | 43 | 12 | 7 | 62 |
| vending | 0 | 1 | 2 | 3 |
| **Total** | **64** | **66** | **14** | **144** |

- 117 places have a floor and a room or point; all but the 3 name-label-only offices get an indoor fit-out.
- 18 places have `floorId: null`; "Without a floor or a spot" below says why for each.
- 8 places have `b: null`: five in residences without a floor plan (three outlets in Yamnuska Hall, the
  Campus Food Hub in Crowsnest Hall, the Campus Service Centre in International House) and three outdoor
  bike repair stands.
- Food and ATM sources print no room numbers, so those places are map points.

## OpenStreetMap, read whole (2026-12-17)

Until then OSM only gave positions of places picked by hand. Now `scripts/osm_places.py` keeps every feature in the campus
grounds with all its tags (`data/osm_pois.json`, 1645 of them), and `fetch_places.py` adds the ones people look for after the
curated places: 51 places (5 pieces of emergency equipment, 23 outdoor spots, 2 theatres, 2 sports fields, and 19 post boxes,
pay stations, motorcycle and scooter parking, map boards and the like). `fetch_amenities.py` adds 5 bike racks the Map For All
lacks. The table above counts the curated places only.

- A curated place wins over an OSM one within 40 m that shares a word of its name.
- `SKIP` in `osm_places.py` gives the reason for each one left out: the same place under another name, gone (On The Go,
  Oriental Wok, The Nest, now the Campus Food Hub), or drawn as a model. Unnamed artworks and memorials are left out too.
- The floor comes only from `level:ref`; OSM's `level` counts from 0, so a place with `level` alone says "floor not known".
- Each run prints how many features have a tag no rule lists.

`scripts/osm_facts.py` (no network; run it after `fetch_places.py` or `osm_all.py`) joins OSM's tags to what we have from
other sources, in `data/osm_facts.json`. `viewer/src/campus/facts/osmFacts.ts` puts them in words.

- Places: 68 curated ones carry every tag of their feature, matched by the words the names share, then by distance; 51 are
  in OSM only. `RENAMED` holds the ones with another name. The card shows OSM's hours only when neither the library nor the
  dining operator gives the place's, with the day of the feature's last edit. They never decide what is "open".
- Washrooms: 10 of 37 joined to a room. The rest have no floor, are a men's and women's pair, or fit several rooms; what
  they say of access is on the building's card, with "room not known".
- Height signs: the Arts, CDC and MacEwan parkades, joined by hand along the ways that lead in.
- OSM and Campus Security disagree on building hours (MacEwan to 23:00 against 22:00; the Olympic Oval too); Campus
  Security's show. OSM's building hours, heights and floor counts are not shown.
- Not used yet: 5 vacant shop units on the core campus.
- What no card uses, these and OSM's building hours, heights and floor counts included, can still be read in the app's
  OpenStreetMap layer (`viewer/src/osm/`), off by default, as OSM has it.

## Quiet, unusual and free places (2026-12-18)

Nine curated places added from rows 4a, 4e and 4f of [public-sources.md](public-sources.md); the counts above leave them out.
Their hours or whereabouts are text in `note` (`ABOUT` in `scripts/places_list.py`), shown on the card and not used to say
open or closed: two of the rooms give no days.

| Place | Position | What its page leaves out |
| --- | --- | --- |
| Science Collections Room | room BI 540, floor 05 | on the plans BI 540 is a 12 m² room beside 540A to 540F; which of them hold the displays |
| Sensory-friendly rooms | rooms MSC 450, MSC 171, TFDL 160G, TFDL 355D | the days MSC 450 and TFDL 160G are open |
| Treadmill desks, Kinesiology Atrium | KNB floor 02 | the block: inferred from the Study Spaces row "Atrium", KNB 146C |
| Treadmill desks, Kinesiology east entrance | KNA | floor |
| Treadmill desks, Hunter Student Commons and TFDL | building | floor and spot; for TFDL the page says "main and upper floors" |

- The library's hours feed has a "Sensory Space" unit, but with no room and no hours (read 2026-12-18), so it is not matched.
- Left out: the spiritual centre the sensory page also names, and the desks at Foothills, Spy Hill and downtown, for which the
  news page gives no building or spot.

## How a place is positioned

- `room`: the printed room number is the `Space.label` of exactly one room in `data/<b>.json`. `x, z` is
  the room centroid through the layout transform (`nav_geometry.to_world`, the same as the viewer's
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
| Gym, studio and pool rooms and floors, Sport Medicine floor | Active Living / Kinesiology floor maps (undated PDFs, main and lower floor) | <https://active-living.ucalgary.ca/sites/default/files/teams/1/Active%20Living%20Basement%20Floor.pdf> | read 2026-12-02 |
| Bookstore, Stör, pharmacy, IT Support, Ombuds and legal clinic rooms | UCalgary Welcome Centre resources | <https://www.ucalgary.ca/student-services/welcome-centre/resources> | read 2026-12-02 |
| Lounges, reading rooms, study and eating areas | UCalgary Interactive Map, `Study_Spaces` feature layer (306 rooms) | <https://services5.arcgis.com/oegdSE8JU1e7fUHu/arcgis/rest/services/Study_Spaces/FeatureServer> | read 2026-12-02 |
| Taylor Family Digital Library floor ("1st Floor Service Desk") | UCalgary Libraries hours | <https://library.ucalgary.ca/hours/> | read 2026-12-02 |
| The Landing floor | UCalgary News, The ABCs of UCalgary | <https://news.ucalgary.ca/news/abcs-ucalgary> | read 2026-12-02 |
| Good Earth in the Kinesiology Complex | Good Earth Coffeehouse location page | <https://goodearthcoffeehouse.com/location/uofc-kinesiology/> | read 2026-12-02 |
| connectFirst ATM, Bike Root, bike repair stands, parcel locker | OpenStreetMap via Overpass | <https://www.openstreetmap.org/copyright> | fetched 2026-12-02 |
| Library and service rooms | UCalgary library, registrar, wellness, accessibility, international, career, Unicard, success centre and food hub pages | see `SOURCES` in `scripts/places_list.py` | read 2026-12-02 |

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
| Oriental Wok, The Nest, On The Go | OSM only | left out (reasons in `osm_places.py` `SKIP`) |
| Bitcoin machine, one unnamed OSM ATM | Old SU page or OSM only, operator unclear | left out |
| Good Earth, Education Block | On the food services and Good Earth pages, not on the campus map or OSM. A 2025 company release says "Education Tower" (EDT); no source gives a floor | kept at building level (EDC); verify |
| Good Earth, Kinesiology | Company page says "within the Kinesiology Complex", near the Jack Simpson Gym; no room or floor | building level (KNB) |
| Brewz & Blendz, KNA 101 | Drawn on the undated Active Living floor map; the current food services page lists Brew & Blendz in Murray Fraser Hall only | left out |
| Bouldering Wall | The lower-floor map draws it without a number; its shape and place (long room off the corridor, stair at the far end, north of KNA 17 and KNA 13) match plan room KNA 62 | KNA 62; verify |
| Aquatic Centre | The floor map draws the pool on the main floor without a number | floor 01, OSM point |
| The Landing | UCalgary News says "second floor", a residence guide (seen only as a search result) says "upper level"; the plan's DC/F02 is a single void (200V) over DC/F01, and OSM tags level 1 | DC floor 01, campus map point |
| Gymnastics Centre | 2019 floor maps say KNB 70, the current maps and the plans' room sizes say KNB 92; KNB 70 is now the Movement Studio | KNB 92 |
| Chaiiwala of London | Permanently closed (Google place page) | removed |
| Tim Hortons Express | OSM draws it about 3 m from Tim Hortons; 2022 photos show one counter in MH 214 | merged into Tim Hortons |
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

- The University District shops west of campus (inside the OSM grounds way, but not the main campus).
- Father David Bauer and Norma Bush Arenas (outside the OSM grounds way) and McMahon Stadium.
- Religious and political places, including the Goddess of Democracy statue, the Faith and Spirituality
  Centre and the Indigenous points layer. The Writing Symbols Lodge was also left out to avoid ceremonial
  or cultural content. The Women's Resource Centre (MSC 482), Sexual and Gender-Based Violence Support
  (MSC 488) and the Office of Institutional Commitments (MT 116) are listed as name labels only. Checked
  2026-12-03: the equity office's page (ucalgary.ca/equity-diversity-inclusion) now names the Office of
  Institutional Commitments, at MT 116 (ucalgary.ca/commitments); the Welcome Centre list still gives its old
  name and AD 116, so it was moved. MSC 482 and MSC 488 match the offices' own pages.
- Study Spaces rows not open to every student (`AVAILABILITY` other than exactly "All Students": one
  faculty, some days only, or a swipe card). The other 270 rows are listed as kind `study` (2026-12-10),
  each with its whole row in `attrs` (seats: `CAPACITY`, type: `NOTES`). The layer's `STATUS` (O, U, C) is not
  documented and is not used. The 25 areas picked by hand on 2026-12-02 keep their names and ids.
- The Q Centre is included as a student support service; remove it from `places_list.py` if it should
  not be shown.
- The Graduate Labour Union, Dinos Athletics. Student clubs and student media were on this list until 2026-12-26: see below.

## Services people searched for, read 2026-12-26

Twelve places added because people who tried the search looked for them, each with an official page:

| Place | Position | What its page says |
| --- | --- | --- |
| Environment, Health and Safety | room PP 010, floor B1 | "Physical Plant - B1 010" |
| Research Services | MT floor 06 | "MacKimmie Tower (MT), 6th Floor", no room |
| Lab NEXT (makerspace) | TFDL floor 03 | "on the third floor of the TFDL", no room |
| Residence laundry rooms, nine halls | the middle of the hall: residences have no floor plan here | the room numbers, or one room on each floor (Kananaskis and Rundle) |

Also searched for, and not listed as no public page read gives a room: Human Resources, a key desk (the Lock Shop, PF 155V, is named for
roof keys only), the ethics boards, a post office (one is in a 2008 calendar only), the hair salon (a 2021 tour names it without a room),
the engineering makerspace, pool tables, a store of free clothes, a loan of crutches. Parking's page says there is no EV charging on campus.

## Student clubs, read 2026-12-26

A club is listed when a public page gives it a room: its own site, its page on the Students' Union's ClubHub, or its faculty's page.
The SU says there are over 300 clubs; most have no room, only a mailbox at the SU (MSC 251), which is not listed as theirs.

- All clubs by name: the Students' Union prints who has a table at each Clubs Week (September and January) as PDFs on
  `su.ucalgary.ca`, and its event calendar names the hosts. `scripts/fetch_clubs.py` reads both (319 clubs on 2026-12-26). A name that
  could be a person's and is on one sheet only is held back.
- ClubHub's own list has descriptions too, but it comes from `/engage/api/`, which its `robots.txt` bars. Single club pages are allowed,
  and were found from faculty pages and a web search, so clubs with a room may be missing.
- The university's own directory of clubs (`contacts.ucalgary.ca/directory/org`) was not read: its certificate expired in May 2025.
- Religious and political clubs are listed like any other (owner's decision, 2026-12-26). The places above stay out.

Where pages disagree, the club's own page is used and the card names the other room:

| Club | Its own page | Another page |
| --- | --- | --- |
| Faculty of Arts Students' Association | SS 1002 (fasaucalgary.ca) | SS 803 (Psychology's page; ClubHub, changed July 2024) |
| Psychology Undergraduate Students' Association | EDC 291 (ClubHub, changed September 2026) | AD 130 (Psychology's page) |
| Kula Ring | ES 830 (ClubHub, changed September 2026) | ES 610 (Anthropology and Archaeology's page) |

CJSW's page says room 312, which our plan has only as 312A and so on, so its exact spot is not known. The Commerce Undergraduate
Society's office is not listed: only social media give a room (SH 462), and our plan lacks it. Its Haskayne Hut is.

## Without a floor or a spot

| Place | What is missing | Why |
| --- | --- | --- |
| Domino's, Starbucks, Subway (Yamnuska Hall), Campus Food Hub (Crowsnest Hall), Campus Service Centre (International House) | floor | the residence has no floor plan |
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
- Opening hours are not stored, but for the text of the quiet places above.
- Place fit-outs are authored by hand from references in `data/interiors/<area>.json`
  (`viewer/src/interior/authored.ts`); a place without an entry shows only its map label.
- A new outlet on the campus map is not added automatically. The script prints the names on the food,
  retail and service layers that `places_list.py` does not list.
- Tables of the eating areas are authored like the outlets; only EEEL 112, KNA 102D and AD 109 keep their
  photo layouts (`viewer/src/interior/photoRooms.ts`): see
  [indoor-accuracy-food.md](indoor-accuracy-food.md#seating-and-planting-seen-in-photos).

## Credits

- University of Calgary: Interactive Campus Map (including Study Spaces), Food Services, Active Living and
  Kinesiology (floor maps), Outdoor Centre, Libraries, UCalgary News, Welcome Centre and student service pages.
- Good Earth Coffeehouse: location page.
- Students' Union, University of Calgary: MacEwan Student Centre tenants.
- © OpenStreetMap contributors, ODbL.
- PizzaForno: location page.
- University of Calgary: Cumming School of Medicine, Downtown Campus and Medical Bookstore pages.
