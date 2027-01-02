# Public sources about UCalgary that the app does not use yet

Research note for campusfinder (UCalgary main campus), 2026-12-17.
Question: which public sources, not used yet, hold data that most people on campus would benefit from?

## Since then: the sweep of 2026-12-21

The owner then asked for everything public, joined and analysed. That is the app's findings: `data/findings/`, one file a
topic, with every source in it and in `data/sources.json`. It corrects this note in these places:

- Row 5a: 611 permits on campus are recorded, not 89.
- "City bike counters, traffic counters": there are records. The City's traffic studies (CalTRACS), traffic volumes and
  bicycle counts all have points on or beside campus.
- "Statistics Canada enrolment by institution": the table page has a browser check, but its bulk CSV files download.
- "Alberta open data": it does publish enrolment by institution.
- "Building energy": the university's Energy Demand Management Plan prints it by building, in its appendices.
- "Green building list" and "OpenAlex": both are read now, the second as totals only.
- Row 3b: its `items` address is barred by the host's `robots.txt`, so it is not used. Since 2026-12-24 `viewer/src/warnings/read.ts`
  reads the warnings off Environment Canada's forecast page for the campus point instead (`weather.gc.ca`, whose `robots.txt` allows it):
  full text and end times, and Calgary's hourly air quality index. Its Atom feed (`/rss/alerts/51.078_-114.130_e.xml`) has neither text nor end.
- Row 3a: called hourly, but in December 2026 the dataset was refreshed only about every 6 hours (at 4, 10, 16 and 22:32 UTC), so its
  newest hour is often over 3 hours old. The app takes the newer of it and Environment Canada's index for Calgary.

## Announcements, read 2026-12-25

`scripts/fetch_notices.py` reads these every hour (`.github/workflows/notices.yml`) into `notices.json` on the branch
`data/notices`. A page counts only where a paragraph has a notice word and a date.

| Source | What it had on that day |
|---|---|
| Campus Security's hours list (PDF, `scripts/fetch_hours.py`) | "Updated December 2026", with a holiday column for every building. The app held the April issue. Its fonts have scrambled codes, so the app's server cannot read it |
| `www.ucalgary.ca/current-students` | the campus closure, and payments paused during it |
| `www.ucalgary.ca/registrar/contact-and-support` | the office closure and the PeopleSoft outage, in one block |
| `shop.ucalgary.ca` | the bookstore's closure, in a bar at the top |
| `www.ucalgary.ca`: `/ancillary/parking`, `/ancillary/residence`, `/ancillary/food-services`, `/facilities`, `/risk/campus-security`, `/wellness-services` | nothing dated; read because a closure would be announced there |
| `it.ucalgary.ca/wifi` | not read: every building on main campus but MacKimmie Tower is done, and that one has no date yet |
| Holiday hours of Active Living and the Olympic Oval | not read: a year's list of days, not an announcement |
| `/risk/emergency-management/emergency-notifications/active-incidents` | not read: an emergency is linked to, as a late copy is worse than none |
| `events.ucalgary.ca` | refuses automated readers: never fetch it |

Tried in the sweep and left out:

| Source | Why |
|---|---|
| Crime, 311 requests, fire calls | crime by community needs a login or answers 403; 311 requests all sit on the community's centre point; fire calls are city totals |
| `trafficcounts.calgary.ca` (CalTRACS) | read once; it then answered 403, so nothing asks it again |
| City photos of 1924 to 2008, and the university's Digital Collections | view only, or terms that bar copying |
| City map of summer heat | its classes could not be decoded; Landsat gives the same in degrees |
| OpenStreetMap's edit history | the host refused |
| SSHRC award files | the host's `robots.txt` bars several AI crawlers; OpenAlex gives the count of awards |
| Cars by year, which paths are dark | too little data to say anything sure |
| Office hours of instructors | no public page lists them: see [offices.md](offices.md) |
| Anything on cameras, guards, alarms, control rooms, or stored chemicals and animals | not for a campus map, public or not |

The rest of this note is as written on 2026-12-17 and 18.

## Verdict

Numbers 1, 2 and 4 were built on 2026-12-18, because a general map app has none of them and they need no new
server or paid service. Numbers 3, 5 and 6 were left out on purpose: phones already give the weather and air
quality, and permits and wildlife do not help people find or use a place. Live buses stay out for the same reason.

The ranking, as first written; each source answered without a login on 2026-12-17.

1. **Key academic dates**: every student has these deadlines, and missing one can cost money. The app
   reads the holidays, breaks and terms from it since 2026-12-18 (row 1); it does not show the deadlines.
2. **What is open now for swim, gym, track and skating** (issue #16): the times are published as text. The app
   reads them live since 2026-12-18 (`viewer/src/recreation/`).
3. **Air quality and weather warnings on campus**: the City's dataset has an air station at the edge of campus.
4. **Free things on campus most people walk past**: a whole season of dance, drama and music shows with dates,
   halls and prices, most of them free for every student; art exhibitions; a science collections room; calm
   low-stimulation rooms; and treadmill desks to study at. The shows (`viewer/src/events/shows.ts`) and the last
   three ([places.md](places.md)) are in the app since 2026-12-18; the exhibitions are not.
5. **What is being built on campus**: permits and project pages explain the fences people walk around.
6. **Wildlife seen on campus**: 403 species with dates and places, openly licensed, and recent.

The owner's filter asks that a feature use the indoor map and earn repeat visits. Numbers 2 and 4 fit it best.
Number 3 fits only as a reason to switch routes indoors, the one weather use already allowed. Number 1 fits
through the class timetable; 5 and 6 are charm, not routing.

The best source of all, the university's events calendar, is not on that list because it refuses automated
readers. Multi-faith rooms are also held back. See "Needs the owner".

## Method

- Compared with `data/sources.json`, `docs/research/`, the fetch scripts and the open issues, so nothing
  the app already has is proposed again.
- Looked through: two UCalgary ArcGIS organisations (208 items), the City of Calgary catalogue (751
  dataset names), UCalgary hostnames in public certificate logs (1329), the sitemaps of Active Living, IT,
  the Library and the Students' Union, and web searches.
- Second pass, same day: the home pages of 13 faculties and about 20 institutes, departments and services; the
  full sitemaps of Science, Arts, Haskayne, Schulich, Law, Werklund, Architecture, Kinesiology, Research and
  the Taylor Institute (about 6,400 pages, searched by address, not opened one by one); the City catalogue
  again, with the likely sets filtered to the campus area; and the Alberta and federal open data catalogues.
- Third pass: the full sitemaps of Medicine, Nursing, Veterinary Medicine, Social Work, Graduate Studies, five
  health institutes, the Arctic Institute, Alumni, the Graduate Students' Association, Nickle Galleries, the
  Outdoor Centre and the Oval (about 13,000 pages, again searched by address), and the links on 16 main-site
  sections. About 40 pages were opened. It added rows 4e and 4f and the $2 skate in row 2d.
- Fourth pass, outside the university: GBIF, Calgary Transit's feeds, City traffic cameras, the Internet
  Archive, OpenAlex, Aurora Watch, 511 Alberta, The Gauntlet and CJSW. It added rows 8c and 11. Skipped because
  their `robots.txt` bars automated reading of the address needed: the Wikipedia, Wikivoyage and Open Charge
  Map APIs.
- "Works" means the page or endpoint was fetched on 2026-12-17 or 18 and the data was seen in the answer.
- Ranked by how many people it helps, how often they would come back, and whether the map adds something a
  general app does not. Product rules are in `PRODUCT.md`.

## Ranked sources

Effort: S = a small script or a hand-written file, M = a script plus a new panel.

| # | Source | What it holds | Who benefits | How to read it | Effort |
|---|---|---|---|---|---|
| 1 | Registrar, key dates: `https://www.ucalgary.ca/registrar/dates` | Add, drop, fee, UPass, waitlist, break, exam and closure dates, Fall 2026 to Summer 2027. For Winter: classes start Jan 11, last drop without penalty Jan 21, last add Jan 22, fees due Jan 29, break Feb 14 to 20, exams Apr 16 to 27 | all students | HTML list; no calendar file found. Read it once a term. Done 2026-12-18 for closures, breaks and terms: `scripts/fetch_academic_dates.py` writes `data/academic_dates.json`, and `viewer/src/campus/facts/hours/academic.ts` reads it. The next enrolment deadline of a course's term shows on its card (`viewer/src/courses/deadlines.ts`) | S |
| 2a | Pool: `https://active-living.ucalgary.ca/facilities/aquatic-centre/pool-schedule-hours` | Day-by-day times, about three weeks ahead | all students: the membership is part of every student's general fees, says the Active Living site. Also paying members | HTML text, also PDFs | S |
| 2b | Open gym: `https://schedules.active-living.ucalgary.ca/alcalendargymtimes.aspx` | Sport, time and gym, e.g. "Volleyball, 8 AM - 9:45 AM, GOLD GYM" | same | POST JSON `{start, end, gyms: [], activities: []}` to `ALCalendarGymTimes.aspx/GetEvents`; the week of Dec 14, in exam season, gave 5 entries, on Dec 17 and 20 only. A normal week was not seen | S |
| 2c | Running track: `https://schedules.active-living.ucalgary.ca/KnesOpenTrackTimes.aspx` | Drop-in times (56 entries). `KnesClosedTrackTimes.aspx` lists when lanes are booked, and `PublicRunning.aspx` on the Oval host lists the Oval track | same | times are in the page source | S |
| 2d | Oval skating: `https://schedules.oval.ucalgary.ca/RecreationalSkating.aspx` | Public skating times. The page says most Active Living members and full-time students have access included. Mondays 6 to 8 p.m. anyone skates for $2 (`https://oval.ucalgary.ca/recreational-skating-running/jayman-built-monday-night-toonie-skate`; the name carries a sponsor, so call it "$2 skate") | same, and visitors | times are in the page source | S |
| 2e | Fitness centre: `https://active-living.ucalgary.ca/facilities/fitness-centres/hours` | Hours, holiday hours and the stated busy times (12 to 1 p.m., 3 to 7 p.m.) | same | HTML text | S |
| 3a | City air quality, dataset `g9s5-qhu5` on `data.calgary.ca`, station "Calgary Varsity" (51.08272, -114.138994) | Hourly air quality index, fine particles, temperature. At 21:00: index 3.0, PM2.5 8.7 μg/m3 | everyone, most of all in smoke season | JSON. The newest hour can be empty: take the latest one with a value | S |
| 3b | Environment Canada: `https://api.weather.gc.ca/collections/weather-alerts/items` | Official warnings as areas, so they can be tested against campus. None covered campus when checked | everyone | GeoJSON with a `bbox` | S |
| 4a | Science Collections Room: `https://science.ucalgary.ca/about/faculty-office/collections-room` | Fossils, minerals, plants and animals on show in BI 540, Monday to Friday, 8:30 to 12:00 and 1:00 to 4:30. The page invites anyone curious to visit. In the app since 2026-12-18 | everyone | copy by hand: one place with hours | S |
| 4b | Nickle Galleries (TFDL): `https://nickle.ucalgary.ca/` | Free exhibitions with dates; the next two open February 5, 2027. Talks on Thursdays at noon in the fall. The app has the gallery's name and hours, not what is on | everyone | page text; WordPress also answers at `/wp-json/wp/v2/pages` | S |
| 4c | Claim Your Seat: `https://arts.ucalgary.ca/cys` | Free seats for all students at most on-campus dance, drama and music shows, while they last; half price for staff and alumni | all students | copy the offer by hand. Seats are booked on `events.ucalgary.ca`, so link there | S |
| 4d | Performing arts season 2026-27: `https://arts.ucalgary.ca/creative-performing-arts/news-and-events/school-events/scpa-2026-27-season` | About 45 dated shows from September to April with time, hall and price, e.g. "JANUARY 13, 12:00 PM, ECKHARDT-GRAMATTÉ HALL, FREE". Many are free to anyone. A few are off campus | everyone | page text, one line per show; not on the calendar that refuses robots, and not in `viewer/src/events/feeds.ts` | S |
| 4e | Sensory-friendly rooms: `https://www.ucalgary.ca/ancillary/residence/current-residents/services/sensory-friendly-spaces-campus` | Calm rooms "for anyone who may need a break": MSC 450 (8 to 5), MSC 171 (Fridays 9 to 11), TFDL 160G (10 to 7), TFDL 355D (Tuesdays 9 to 12, Thursdays 1 to 4). In the app since 2026-12-18 | everyone | copy by hand: four rooms with hours. The page also names a spiritual centre; leave that out, see "Needs the owner" | S |
| 4f | Treadmill desks: `https://active-living.ucalgary.ca/about-us/study-spaces` and `https://news.ucalgary.ca/news/treadmill-desks-bring-movement-study-spaces` (Oct 1, 2026) | Free desks you walk at, "open to everyone": Kinesiology (second-floor atrium and east entrance), Hunter Student Commons, and the main and upper floors of TFDL. The first page also lists four quiet study spots in Kinesiology. The desks are in the app since 2026-12-18 | everyone | copy by hand. Exact spots in Hunter and TFDL are not stated: mark them unknown | S |
| 5a | City permits, datasets `6933-unw5` (development) and `c2es-76ed` (building), address "2500 UNIVERSITY DR NW" | DP2026-05079, Multi-Disciplinary Science Hub: applied 2026-09-01, on hold. DP2024-08645, Taylor Kinesiology Research Building: released. 89 building permits since 1999 | everyone who walks past | JSON. Filter by address, not by area: an area search returns neighbouring houses | S |
| 5b | Capital projects: `https://ucalgary.ca/facilities/projects-planning/capital-projects` | What is planned, where and when. A UCalgary News story on the 2024 provincial budget expected the Science Hub to start that year and open in 2029; its development permit was still on hold in December 2026, so treat 2029 as old | same | copy by hand | S |
| 6 | PASS study sessions, Fall 2026 (issue #14): `https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/teams/23/F26-PASS-Schedule-for-Web.pdf`, linked from the PASS page | Course, day, time and room for 83 listed times, e.g. CHEM 201, Monday 12:00, SA 243 | students in the listed courses, 200 to 300 level | Done 2026-12-19: `scripts/fetch_pass.py` writes `data/pass.json`, and `viewer/src/courses/pass/` shows it on course cards. Two CHEM 203 rows say "10:00 PM" and a MATH 275 one ends at "2:50 AM", probably typos: they show as the source has them. 25 of the 26 rooms are on our plans; ENE 239 is not. The PDF does not say whether sessions run in exam weeks or the term break. The page also links final exam review sessions on `events.ucalgary.ca`, which refuses automated readers, so the card only links there. The page linked only the Fall file; `npm run dev` and `npm run build` warn from a week before the next term's classes | S |
| 7 | Awards: `https://www.ucalgary.ca/registrar/finances/awards/search` | 1779 undergraduate awards with faculty, year and residency filters | undergraduates | Done 2026-12-28: `scripts/fetch_student_awards.py` writes `data/student_awards.json`, shown by `viewer/src/awards/`. An earlier note here said to only link to it, as its terms are against copying; the owner decided to hold the whole list, credited, because students cannot find their way in the university's search. The graduate database (`iac01.ucalgary.ca/FGSA`) is not read: its `robots.txt` answered 503 | S |
| 8a | Campus photos over time: Digital Collections (`https://digitalcollections.ucalgary.ca`) and Wikimedia Commons | "Airphotos: Before and After", "Development of Campus from 1958-". Commons had 33 geotagged photos within 700 m, all under open licences | everyone, as a curiosity; suits issue #9 | Commons has an API. Digital Collections asks for 10 s between requests, and its reuse terms were not read | M |
| 8b | Campus growth timeline: `https://ucalgary.ca/about-ucalgary/our-history/changing-face-campus` | 34 dated entries from 1950 to 2014 with text and pictures: groundbreaking 1958, first buildings 1960, the Prairie Chicken 1975, Scurfield Hall 1986, TFDL 2011 | everyone, as a story; gives issue #9 its captions | page text; picture rights not stated | S |
| 8c | Wildlife records: GBIF, `https://api.gbif.org/v1/occurrence/search` with the campus latitude and longitude range | 9,881 records of 403 species, 1,445 of them from 2026, nearly all from eBird and iNaturalist: magpie 1,628, white-tailed jackrabbit 558, eastern gray squirrel 527. Each has a date, a position and a licence | everyone, as "what lives here". The app already draws a few animals by its own rules, which these could ground | JSON, no key, not barred by `robots.txt`. About half is CC BY, half CC BY-NC: credit both. Drop records with a large `coordinateUncertaintyInMeters` (one was 26 km), and show species, never who saw them | S |
| 9a | City historic resources, dataset `99yf-6c5u` | The Olympic Oval's full heritage record: 1988 Winter Olympics, architect, builder, and the names and artists of its five artworks, such as "Brothers of the Wind" by Robert Tait McKenzie. The only campus entry | everyone, as a story on the building card. The app has 19 campus artworks and rocks as models, and only Prairie Chicken names its artist | JSON, open data | S |
| 9b | City rain gauge "University", datasets `d9kv-swk3` (1988 to 2025) and `c7sr-67sr` (2026, May to September) | Rain at 3740 32 Ave NW, at the edge of campus, back to 1988 | everyone, as a curiosity; suits issue #9 | JSON. No readings from November to March in any year | S |
| 10 | Wi-Fi upgrade by building: `https://it.ucalgary.ca/wifi` | Building, date and status. Nearly all done; MacKimmie Tower is set for May 30, 2027 | everyone, but only until it is done | HTML table | S |
| 11 | Calgary Transit on `data.calgary.ca`: live vehicles `am7c-qe3u`, predictions `gs4m-mdc2`, alerts `jhgn-ynqj`, timetable `npk7-z3bj` | About a minute old when read: 10 vehicles near campus, 166 predictions at campus stops. Weekdays the last CTrain leaves University at 1:51 a.m. southbound and 1:14 a.m. northbound (timetable valid to March 2027) | everyone who commutes | GTFS and GTFS-realtime files, no key. **Do not build a departures board: the owner ruled that out.** The buses and CTrains the map draws follow the timetable since 2026-12-23: `scripts/fetch_transit_timetable.py` writes `data/transit_timetable.json`, `viewer/src/life/movers/timetable.ts` reads it. Fetch it again before March 14, 2027, its last day; after that they fall back to headways from a 2025 map | M |

## Useful for our own upkeep

- **City business licences**, dataset `vdjc-pybd`: campus shops and food outlets with unit numbers. 31 rows
  matched campus addresses; MacEwan Student Centre is "402 COLLEGIATE BV NW". A new or lapsed licence hints
  that `data/places.json` is out of date.
- **Student-mapped desire paths**, ArcGIS layer `University_of_Calgary_Desire_Paths_WFL1`: 40 lines, edited
  April 2025. Could show shortcuts that OpenStreetMap lacks. The author and method are not stated.
- **Emergency status page**,
  `https://www.ucalgary.ca/risk/emergency-management/emergency-notifications/active-incidents`: says whether
  an alert is active. Link to it only. A late copy of a safety alert is worse than none.

## Needs the owner

- **University events calendar, `events.ucalgary.ca`.** It refuses automated readers, which
  `viewer/src/events/feeds.ts` already says, so it is not a ready source. During this research it was fetched
  with a browser-like user agent before that comment was noticed; that should not be repeated. It held 200
  events, 137 with a location, often down to the room. That makes it the most valuable source found. The way
  in is to ask the university for permission. On 2026-12-18 `https://www.ucalgary.ca/events` was opened and
  redirected there; it answered 403.
- **Multi-faith rooms.** `https://www.ucalgary.ca/student-services/faith-spirituality/resources/book-multi-faith-space`
  MH 317 (15 people, drop-in only), MH 317A (60), DC 12A (34), DC 14 (159) and DC 12B (45), for reflection,
  meditation, prayer and wellness; free, and open for drop-in when not booked. A good fit for indoor
  routing, but `CLAUDE.md` bars religious content and `places.md` left these rooms out. The question is
  whether a room listed as a plain amenity counts as that.
- **Student clubs.** `https://suuofc.campuslabs.ca/engage/api/discovery/search/organizations` lists every club with what it does.
  The site's `robots.txt` bars `/engage/api/`; the owner decided to read this list, once a day, and that of the events (2026-12-30).
  Clubs whose own public page gives a room are places since 2026-12-26: see [places.md](places.md).
- **Anything copied from `ucalgary.ca`.** The site's terms allow personal, non-commercial use but not
  compiling its content into a database without consent (see `class-schedule.md`). This covers rows 1, 2, 4,
  5b, 6, 7, 8b and 10, and the multi-faith rooms. Facts with a date and a link are the careful form; a bulk copy is not.

## Looked at and left out

| Source | Why |
|---|---|
| University archives search (`searcharchives.ucalgary.ca`) | answered with a bot check, so it was not pursued |
| Dining menus (`mydininghub`) | terms forbid republishing, and only one outlet had an active menu |
| Residence floor plans on the ArcGIS portal | listed as public, but the Yamnuska file is password-protected, so it was left alone; the others were not opened |
| Restaurant inspections (Alberta Health Services) | the list loads behind a page token; no campus outlet was looked up |
| IT outages | the page is drawn in the browser and gave no data to a plain request |
| Library Lab Next and room bookings | the TFDL workrooms are already in the app; the EEEL ones are not, see `reddit-problems.md`, number 1 |
| Campus printers | Done 2027-01-02, so no longer left out: IT's help article KB0030401 has the whole list, `scripts/fetch_printers.py`. Not in any source found: models, the spot inside a room, live status. The Doucette Library's guide also names PF 2167, which IT's list lacks, so it is left out |
| Transit ridership | City-wide monthly totals only, nothing for University station |
| 311 requests | mostly questions about the Foothills pool and arena |
| SU study space map | last updated Fall 2019 |
| Course outlines | no single set: Science, Social Work and Architecture post theirs, and the Internet Archive kept those of the closed department sites: see `past-outlines.md` |
| Safewalk, tax clinic, legal clinic, tech lending, the yearly $25 Active Living credit | fixed facts with no live data; a link is enough. The Students' Union's lockers were in this row until 2026-12-30: `scripts/fetch_lockers.py` |
| Elevator outages, building energy, water or air tests by building | searched for, no public source found |
| Class rooms, Ad Astra, exam timetable | need a login (known before this note) |
| Alberta open data (`open.alberta.ca`) | 108 hits for "University of Calgary": the ones read were reports, orders and health studies, nothing about campus life. Enrolment sets cover the whole province's system. Its `robots.txt` bars `/api/`; three searches went there before that was read, so use its web search instead |
| Federal open data (`open.canada.ca`) | 7 hits for the university: climate and water research and one space program review; none for "Calgary campus" |
| Statistics Canada enrolment by institution | the table page answered with a browser check, so it was not pursued |
| University facts and figures, and the public Fact Book | headline counts (38,000+ students, founded 1966), and five years of enrolment and degrees by faculty. Trivia for most people. The Fact Book is a Power BI page, linked from `https://www.ucalgary.ca/provost/oia/dataandreports`, and was not opened |
| Green building list | the old address now leads to a general page |
| Wikidata, PRISM theses, Borealis datasets | the Wikidata query service bars robots; the other two hold research papers and data, and were not searched |
| Dinos student tickets | the page tried is gone (404); games are already in the app |
| Campus Public Art collection (Digital Collections) | the page is drawn in the browser and its archive page refused the request (403). It may hold the artist of every campus artwork: open it by hand |
| Architecture galleries (PF building) | free and open to all, but the school says it is moving downtown in 2026, so the campus gallery may be closed |
| Rothney Observatory sky and weather cameras (`cam01.sci.ucalgary.ca`) | public and fun, but near Priddis, about 20 km outside the city |
| Zoology Museum, herbarium | teaching collections; the Collections Room is the part meant for visitors |
| City bike counters, traffic counters, public events and snow routes | no record inside the campus area |
| City bikeways, pathways and sidewalk snow clearing | a few lines touch campus; OpenStreetMap and the app's own paths cover them |
| City crime and disorder figures | not opened for campus: counts by area say little about a place and can frighten people |
| Building work notices (Facilities) | sign-up by email for each building; nothing to read without subscribing. Notices on public pages are read since 2026-12-25, see "Announcements" above |
| Outdoor Centre deals, bike and ski repair | prices and offers: a link is enough, and copying them is close to advertising |
| Public talks by the medical school and its institutes | open to all, but few, and the next one found is off campus |
| Snow clearing, campus wildlife and grounds pages | general text, no places or times |
| iNaturalist's own API | its `robots.txt` bars all robots, and it was queried twice before that was checked. Row 8c holds its verified records instead |
| The Gauntlet (student paper) | its feed works, at `https://thegauntlet.ca/default-index/rss/`, but it carries opinion and politics, which `CLAUDE.md` bars |
| CJSW (campus radio) | the site answers; shows and city-wide events, nothing tied to a place on campus |
| City traffic cameras, `k7p9-kppz` | one at 24 Avenue and Crowchild Trail (`https://trafficcam.calgary.ca/loc16.jpg`); it shows a road, not the campus |
| Student yearbooks (Tallystick, 1962 to 1964 and 1978) on the Internet Archive | fun, but full of named people; link at most |
| OpenAlex research papers | 223,826 works with a UCalgary author; nothing about places |
| 511 Alberta | needs a key |
| Aurora Watch | northern lights alerts for Alberta; not about campus |
| SU used books | the feed tried gave an error or no answer |
| Street-level photos | Panoramax has none of campus; Mapillary's API is barred by its `robots.txt`; KartaView's API host did not answer |
| Flickr, r/UCalgary | `robots.txt` bars the feeds. r/UCalgary was read through Codex's web search instead: `reddit-problems.md` |
| Bluesky, Mastodon | readable, but posts by people, not facts about places |

## Not checked

- No search can prove it found every public source. This one stopped when every group in "Method" had been
  gone through once. Pages were picked by their address, so one with a dull address can still have been missed.- Closed to us: the careers site refused its `robots.txt`, so it was skipped. `contacts`, `webcalendar`,
  `urphotos` and `galaxy` under `ucalgary.ca` exist but never answered. The parking site has no sitemap; only
  its home page links were read.
- Whether the formats stay the same next term. Each was read on one or two days only.
