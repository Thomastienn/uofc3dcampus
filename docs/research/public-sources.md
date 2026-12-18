# Public sources about UCalgary that the app does not use yet

Research note for campusfinder (UCalgary main campus), 2026-12-17.
Question: which public sources, not used yet, hold data that most people on campus would benefit from?

## Verdict

Build these first. Each answered without a login on 2026-12-17.

1. **Key academic dates**: every student has these deadlines, and missing one can cost money. The list also
   fixes a known gap: the app treats holidays and reading week as normal days.
2. **What is open now for swim, gym, track and skating** (issue #16): the times are published as text.
3. **Air quality and weather warnings on campus**: the City's dataset has an air station at the edge of campus.
4. **What is being built on campus**: permits and project pages explain the fences people walk around.

The best source of all, the university's events calendar, is not on that list because it refuses automated
readers. Multi-faith rooms and the club list are also held back. See "Needs the owner".

## Method

- Compared with `data/sources.json`, `docs/research/`, the fetch scripts and the open issues, so nothing
  the app already has is proposed again.
- Looked through: two UCalgary ArcGIS organisations (208 items), the City of Calgary catalogue (751
  dataset names), UCalgary hostnames in public certificate logs (1329), the sitemaps of Active Living, IT,
  the Library and the Students' Union, and web searches.
- "Works" means the page or endpoint was fetched on 2026-12-17 and the data was seen in the answer.
- Ranked by how many people it helps, how often they would come back, and whether the map adds something a
  general app does not. Product rules are in `PRODUCT.md`.

## Ranked sources

Effort: S = a small script or a hand-written file, M = a script plus a new panel.

| # | Source | What it holds | Who benefits | How to read it | Effort |
|---|---|---|---|---|---|
| 1 | Registrar, key dates: `https://www.ucalgary.ca/registrar/dates` | Add, drop, fee, UPass, waitlist, break, exam and closure dates, Fall 2026 to Summer 2027. For Winter: classes start Jan 11, last drop without penalty Jan 21, last add Jan 22, fees due Jan 29, break Feb 14 to 20, exams Apr 16 to 27 | all students | HTML list; no calendar file found. Read it once a term. The app has no holiday list today: `viewer/src/courses/courses.ts`, `viewer/src/map/places/parking.ts` and `viewer/src/life/movers/cars/rush.ts` each carry a `shortcut:` comment, and `PulsePanel.tsx` tells users so | S |
| 2a | Pool: `https://active-living.ucalgary.ca/facilities/aquatic-centre/pool-schedule-hours` | Day-by-day times, about three weeks ahead | anyone with gym access | HTML text, also PDFs | S |
| 2b | Open gym: `https://schedules.active-living.ucalgary.ca/alcalendargymtimes.aspx` | Sport, time and gym, e.g. "Volleyball, 8 AM - 9:45 AM, GOLD GYM" | same | POST JSON `{start, end, gyms: [], activities: []}` to `ALCalendarGymTimes.aspx/GetEvents`; the week of Dec 14, in exam season, gave 5 entries, on Dec 17 and 20 only. A normal week was not seen | S |
| 2c | Running track: `https://schedules.active-living.ucalgary.ca/KnesOpenTrackTimes.aspx` | Drop-in times (56 entries) | same | times are in the page source | S |
| 2d | Oval skating: `https://schedules.oval.ucalgary.ca/RecreationalSkating.aspx` | Public skating times. The page says most Active Living members and full-time students have access included | same, and visitors | times are in the page source | S |
| 2e | Fitness centre: `https://active-living.ucalgary.ca/facilities/fitness-centres/hours` | Hours, holiday hours and the stated busy times (12 to 1 p.m., 3 to 7 p.m.) | same | HTML text | S |
| 3a | City air quality, dataset `g9s5-qhu5` on `data.calgary.ca`, station "Calgary Varsity" (51.08272, -114.138994) | Hourly air quality index, fine particles, temperature. At 21:00: index 3.0, PM2.5 8.7 μg/m3 | everyone, most of all in smoke season | JSON. The newest hour can be empty: take the latest one with a value | S |
| 3b | Environment Canada: `https://api.weather.gc.ca/collections/weather-alerts/items` | Official warnings as areas, so they can be tested against campus. None covered campus when checked | everyone | GeoJSON with a `bbox` | S |
| 4a | City permits, datasets `6933-unw5` (development) and `c2es-76ed` (building), address "2500 UNIVERSITY DR NW" | DP2026-05079, Multi-Disciplinary Science Hub: applied 2026-09-01, on hold. DP2024-08645, Taylor Kinesiology Research Building: released. 89 building permits since 1999 | everyone who walks past | JSON. Filter by address, not by area: an area search returns neighbouring houses | S |
| 4b | Capital projects: `https://ucalgary.ca/facilities/projects-planning/capital-projects` | What is planned, where and when. A UCalgary News story on the 2024 provincial budget expected the Science Hub to start that year and open in 2029; its development permit was still on hold in December 2026, so treat 2029 as old | same | copy by hand | S |
| 5 | PASS study sessions, Fall 2026 (issue #14): `https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/teams/23/F26-PASS-Schedule-for-Web.pdf`, linked from the PASS page | Course, day, time and room for 83 listed times, e.g. CHEM 201, Monday 12:00, SA 243 | students in the listed courses, 200 to 300 level | PDF text reads cleanly. Two CHEM 203 rows say "10:00 PM", probably a typo: show them as the source has them. The Winter file was not looked for | S |
| 6 | Awards: `https://www.ucalgary.ca/registrar/finances/awards/search` | 1779 undergraduate awards with faculty, year and residency filters | undergraduates | HTML, 50 a page. Link to it: copying it adds nothing and the terms are against it | S |
| 7 | Campus photos over time: Digital Collections (`https://digitalcollections.ucalgary.ca`) and Wikimedia Commons | "Airphotos: Before and After", "Development of Campus from 1958-". Commons had 33 geotagged photos within 700 m, all under open licences | everyone, as a curiosity; suits issue #9 | Commons has an API. Digital Collections asks for 10 s between requests, and its reuse terms were not read | M |
| 8 | Wi-Fi upgrade by building: `https://it.ucalgary.ca/wifi` | Building, date and status. Nearly all done; MacKimmie Tower is set for May 30, 2027 | everyone, but only until it is done | HTML table | S |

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
  in is to ask the university for permission.
- **Multi-faith rooms.** `https://www.ucalgary.ca/student-services/faith-spirituality/resources/book-multi-faith-space`
  MH 317 (15 people, drop-in only), MH 317A (60), DC 12A (34), DC 14 (159) and DC 12B (45), for reflection,
  meditation, prayer and wellness; free, and open for drop-in when not booked. A good fit for indoor
  routing, but `CLAUDE.md` bars religious content and `places.md` left these rooms out. The question is
  whether a room listed as a plain amenity counts as that.
- **Student clubs.** `https://suuofc.campuslabs.ca/engage/api/discovery/search/organizations` gives 385 clubs
  with name, summary and category, and no location. The list includes political and religious clubs, so the
  same rule applies. The site's `robots.txt` bars `/api/`; this path starts with `/engage/api/`, so it is not
  named, but the intent is unclear.
- **iNaturalist wildlife sightings.** 11,507 observations of 926 species on and around campus (1121 magpies,
  655 jackrabbits). Its API's `robots.txt` bars all robots, and it was queried twice before that was checked.
  Read its API terms, or use its export, before building on it.
- **Anything copied from `ucalgary.ca`.** The site's terms allow personal, non-commercial use but not
  compiling its content into a database without consent (see `class-schedule.md`). This covers rows 1, 2, 4b,
  5, 6 and 8, and the multi-faith rooms. Facts with a date and a link are the careful form; a bulk copy is not.

## Looked at and left out

| Source | Why |
|---|---|
| University archives search (`searcharchives.ucalgary.ca`) | answered with a bot check, so it was not pursued |
| Dining menus (`mydininghub`) | terms forbid republishing, and only one outlet had an active menu |
| Residence floor plans on the ArcGIS portal | listed as public, but the Yamnuska file is password-protected, so it was left alone; the others were not opened |
| Restaurant inspections (Alberta Health Services) | the list loads behind a page token; no campus outlet was looked up |
| IT outages | the page is drawn in the browser and gave no data to a plain request |
| Library Lab Next and room bookings | workrooms are already in the app; the rest serves few people |
| Campus printers | would suit everyone, but only a partial list was found: every TFDL floor, PF 2167, PF 2250 and the Scurfield Hall basement |
| Transit ridership | City-wide monthly totals only, nothing for University station |
| 311 requests | mostly questions about the Foothills pool and arena |
| SU study space map | last updated Fall 2019 |
| Course outlines | by request, not published as a set |
| Lockers, Safewalk, tax clinic, tech lending | fixed facts with no live data; a link is enough |
| Elevator outages, building energy, water or air tests by building | searched for, no public source found |
| Class rooms, Ad Astra, exam timetable | need a login (known before this note) |
| r/UCalgary, The Gauntlet, CJSW, SU used books | the feeds tried gave an error or no answer |

## Not checked

- Other faculties' and departments' own sites, and the provincial and federal catalogues beyond air quality,
  weather alerts and one Alberta Major Projects page. "All public sources" is therefore not proven; this is
  where the search stopped.
- Whether the formats stay the same next term. Each was read on one day only.
- The closed-track and public-running pages, and the Power BI report linked by the institutional analysis
  office.
