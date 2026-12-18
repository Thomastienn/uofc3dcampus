# Class schedule by room

Research note for roadmap phase 3 ("what class is this room hosting").
Question: which UCalgary sources say what class is in a room and when, can a script read them
without a login, and can a script re-read them every term?

Sources checked 2026-12-10, again 2026-12-17. Rule applied: read only what is public without a login; never use
anyone's university login (roadmap decision 8). Places, not people (decision 4,
replaced on 2026-12-17 by the sourcing rules in `PRODUCT.md`), with one exception since 2026-12-11: course cards name
each section's instructors.

## TL;DR

- **No public source maps rooms to classes, and this looks deliberate.** In 2023, after the
  Waterloo stabbing, most Canadian universities pulled class locations from public view (see
  "Why rooms are hidden"). UCalgary's own public class search shows every section's times but
  leaves the Room column blank for guests.
- **The full schedule** lives in PeopleSoft and Ad Astra, behind the university's Microsoft SSO.
- **Public and useful:** the guest class search (sections, kinds of class, times, no rooms), the
  Coursedog catalog (course details) and the Classroom Search Tool (room facts).
- **Route to rooms:** ask the Registrar's scheduling team (schedule@ucalgary.ca). See "The ask".
  Fallback: an access request for a past term. Do not infer rooms from times, capacities or
  anything else: a guessed room shown as fact breaks decision 5.

## Sources

| Source | Public without login? | Holds | Re-fetchable each term? |
|---|---|---|---|
| PeopleSoft guest class search ("Class Schedule"), see below | Yes, with a client that keeps cookies | Every section: code, `01-LEC`/`T01-TUT`, days and times, dates, campus, instructor. **Room blank for guests** | Yes, by replaying form posts per term and subject. Brittle |
| Ad Astra, `https://ca.aaiscloud.com/UCalgary/` | No. Every page redirects to `Logon.aspx`, a SAML post to Microsoft SSO | Room booking and scheduling grids: the full room-by-time schedule | n/a |
| PeopleSoft Student Centre and Schedule Builder | No | Sections, times, rooms | n/a |
| Coursedog catalog, `https://calendar.ucalgary.ca/` | Yes | Catalog only (see below) | Yes |
| Classroom Search Tool, `https://www.ucalgary.ca/student-services/calendar-scheduling/general-assignment-rooms/classroom-search-tool` | Yes | Room facts, one page per room: `.../classroom-search-tool/room-<building>-<number>` (e.g. `room-ab-617`) | Yes. Stable URLs |
| PASS schedules (Student Success Centre), PDFs linked from `https://ucalgary.ca/student-services/student-success/learning-support/pass` | Yes | Rooms and times of PASS study sessions for about 20 to 40 first and second-year courses (e.g. `CHEM 203, Monday, 3:00PM - 3:50 PM, ST 130`). Not classes | Yes, but file names change each term |
| Science "Courses and Outlines" pages and outline PDFs, e.g. `https://science.ucalgary.ca/mathematics-statistics/courses-and-outlines/winter-2026` | Yes | Lecture times, no rooms | Yes |
| Social Work timetables, `https://socialwork.ucalgary.ca/sites/default/files/teams/2/timetables/<year>_<Term>_<program>.pdf` | Yes | Times; location only "Calgary", "Online" or "Off-campus" | Yes |
| Other faculty outlines (Cumming, SAPL, Werklund), Schulich first-year block schedule | Yes | Times at best; location blank or "check D2L" | Scattered |
| Final exam schedule | No. `https://ucalgary.ca/registrar/exams`: Student Centre only, no longer posted on the website | n/a | n/a |
| Students' Union events, `https://su.ucalgary.ca/calendar/` | Yes, with an iCal feed (`?ical=1`) | SU events with locations. Not classes | Yes |

## Guest class search

- URL: `https://csprd.my.ucalgary.ca/psp/csprd/EMPLOYEE/SA/c/COMMUNITY_ACCESS.CLASS_SEARCH.GBL?public=yes`.
  The university links it as "Class Schedule" in the top bar of several public pages (e.g.
  `https://www.ucalgary.ca/international/study-abroad/incoming-exchange/courses`).
- A client without cookies gets "You must have cookies enabled... Sign in to PeopleSoft". With
  cookies it serves the search form and no sign-in.
- Terms offered on 2026-12-10: Fall 2024 to Winter 2027 (`2271`). Same term ids as Coursedog.
- Tested by hand: CPSC 219 Winter 2027 gave 12 rows (`01-LEC`, `T01-TUT`..., `WeFr 4:00PM -
  5:50PM`, `2027/01/11 - 2027/04/13`). Location is only "Main UofC Campus" or "Web Based
  Course". Room was empty in every row of every search tried.
- Public code that replays the form posts: `swanserquack/study-abroad-matcher`
  (`scraper/helpers/peoplesoft.py`, AGPL-3.0). `robots.txt` is a 404. No terms page found.
- Use without rooms: when each course meets, by time slot. Not enough for "what is in this room".
- Confirmed 2026-12-10 by script: the results table has a Room column header, but no row has a
  room cell for guests.
- Confirmed 2026-12-17: a section's own page has no room field either. Its "Meeting Information" lists
  days and times, instructor and dates. None of the 3666 Winter 2027 pages in `local/peoplesoft/enrolment/`
  holds one; the finest place given is the campus ("Main UofC Campus"), never a building.
- Flow: load the form (sets cookies, gives `ICSID` and `ICStateNum`), post the term
  (`ICAction=CLASS_SRCH_WRK2_STRM$35$`), post the search (`CLASS_SRCH_WRK2_SSR_PB_CLASS_SRCH`,
  subject plus course number "greater than or equal to 0"), and over 50 classes confirm with
  `#ICSave`. Over 250 sections the search refuses; split by career, then by course number.
- Fetched by `scripts/fetch_sections.py`: every column to `local/peoplesoft/sections-<term>.json`
  and to `data/sections/<term>.json`.
- Enrolment is not in the results table, only on each section's own page (post
  `ICAction=MTG_CLASS_NBR$<row>` from the results): class capacity, students enrolled, wait list and
  reserved seats. Combined sections (taught together) each show the whole group's total; a section's
  own number is on its line in the group's list. So it takes two requests a section, about an hour a term.
- Fetched by `scripts/fetch_enrolment.py`: every field to `local/peoplesoft/enrolment/<term>/`, main
  campus sections to `data/enrolment/<term>.json`. First read 2026-12-12 (UTC), Winter 2027. Seven lectures
  listed on 2026-12-10 were gone from the search by then (`gone` in the file), so they are not counted.
- Read it again after add/drop: Winter enrolment read in December still changes.
  `node viewer/bake/courses.ts` warns when it is due.

## Third-party tools

- No aggregator covers UCalgary sections with rooms. Coursicle does not support UCalgary.
- ScheduleStorm (`Step7750/ScheduleStorm-Server`, last push 2022) logged in with a student
  account; its code says UCalgary has no public course directory. Out (decision 8).
- Other GitHub projects are catalog or degree planners, or add-ons to the logged-in Schedule
  Builder. No empty-room finder for UCalgary found.

## Why rooms are hidden

- 2023: Waterloo, Guelph, Toronto, York, Western, McMaster, Brock and Windsor removed class
  locations from public view after the Waterloo stabbing
  (`https://toronto.ctvnews.ca/this-is-why-some-ontario-universities-are-pulling-course-info-from-public-sites-1.6540587`).
- The Waterloo Open Data API dropped class locations and instructors on 2023-09-18. SFU removed
  building and room from public outlines in 2023-11. UAlberta's catalogue shows times but says
  "Login to view Locations".
- No Canadian university found still publishing rooms openly. Buildings are another matter: the University of
  Toronto's Faculty of Information lists a building code per class, without a login and, in the part read, without
  a room number (`https://ischool.utoronto.ca/timetable/`, read 2026-12-17). Its university-wide Timetable Builder
  needs JavaScript and was not read.
- So republishing current room-by-time data, even from a public source, could undo a safety
  decision. Any source for this phase must come with the university's agreement.

## The ask

Owner: the Registrar. The Instructional Scheduling and Space Utilization Policy (s.4.1) has the
Registrar prepare and "publish the final Schedule of Classes for each Term". The team is Calendar
and Scheduling, schedule@ucalgary.ca, which already shares Astra room-availability information on
request.

Ask for one of these, least sensitive first. Name the safety concern up front.

1. When each general-assignment room is in use: room, term, day, start, end. No course. Enough
   for "no class scheduled until 14:00". CSV per term, ideally at a standing URL.
   Or the building of each class (class number, building code) and no room, as the University of Toronto's
   Faculty of Information publishes. Enough for "what is on in this building now".
2. The same plus course code, section and kind of class, never instructors. Possibly only after
   the add and drop deadline, or for past terms.
3. Turn on a public Ad Astra view: Astra has a view-only guest role and embeddable calendars.

Fallback: a request under Alberta's Access to Information Act (in force 2025-06-11) to the Access
and Privacy Office (accessandprivacy@ucalgary.ca). $25, 30 business days, one-off, so re-filed
each term. Ask for a past term without instructors as CSV: the likely refusal ground is the
public safety exception (s.21), which a past term weakens. UCalgary calls these requests a last
resort when a routine channel exists.

## Terms of use

`https://www.ucalgary.ca/website-terms-conditions` allows personal, non-commercial use and forbids
compiling the site's content into a database or downloading it without consent, and unreasonable
load. Keep fetches light.

## Coursedog details

- School id: `ucalgary_peoplesoft`. API base: `https://app.coursedog.com/api/v1/`.
- The public calendar site calls these from the browser (seen in its network requests):
  - `ucalgary_peoplesoft/general/terms`: every term with id, name and start and end dates.
    Answers without any header. Term id pattern: `2` + two-digit year + semester code
    (`2001` = Winter 2000).
  - `ucalgary_peoplesoft/general/localizations`, `ucalgary_peoplesoft/general/semesterNames`.
  - `ca/ucalgary_peoplesoft/catalogPages/<pageId>/courses` and
    `ca/ucalgary_peoplesoft/catalogPages/<pageId>/<id>`: catalog pages.
  - `cm/ucalgary_peoplesoft/courses/search/%24filters?catalogId=SlDy09dTGXISRt4FXDci&skip=&limit=...`:
    the course list. Without `columns` it returns every field. A `status` is `Active` filter in
    the POST body narrows 37195 course versions to about 6100 active courses.
- **The `ca/...` and `cm/...` catalog endpoints need `Origin: https://calendar.ucalgary.ca`.** Without it they
  return `401 {"error":"Unauthenticated"}`; with it, `200`. This is the header every visitor's
  browser sends, so it reads the same public data the site shows.
- `ucalgary_peoplesoft/rooms` returns `401` and is not used by the public site. Not pursued:
  guessing endpoints the public site never calls is outside the sourcing rule.
- Coursedog has no public class search product.
- Course page example: `https://calendar.ucalgary.ca/courses/1071641` (CPSC 231).
- Use: enrich a class once another source gives its course code (title, description, kind of
  class). The term dates can trigger the per-term rebuild.
- Fetched by `scripts/fetch_courses.py`: every field to `local/coursedog/courses.json`, the
  student-facing fields (no editor names or emails) to `data/courses.json`.

## Keeping data current

Schedules change every term and shift until the add and drop deadline, and room swaps happen
later too. Whatever source is used must be fetched by a script on a schedule, not copied once:

- One script per source under `scripts/`, writing a dated file with `fetchedAt`.
- A scheduled CI job (weekly during term) re-runs it, commits when the data changed, and
  redeploys. The site stays static (decision 6).
- Before committing, fail on a sharp drop in room count, many rooms not matching our room list,
  or the wrong term. On failure keep the old data; the interface shows its date (decision 5).

## Dead ends checked 2026-12-17

- `https://contacts.ucalgary.ca/info/<dept>/courses/<term>`, old department course lists: the certificate expired
  2025-05-07, and the newest term the Wayback Machine has is Winter 2025. Four archived course pages (Fall 2022
  to Winter 2025) give times and instructors, no rooms.
- Four Fall 2026 outlines (CPSC 231, CPSC 355, PHYS 211, PHYS 303): lecture times, no room or building.
- `https://iqst.ucalgary.ca/education/` lists quantum courses with a location column, says a search result; the
  page answers 403 to scripts, so what the column holds is unknown.
- The "current students" pages of Law, Haskayne, Nursing, Kinesiology, Werklund, SAPL and Schulich link no
  timetable with rooms: each sends students to the same guest class search. Law's own timetables are on its
  SharePoint, says a search result.

## Not checked

- Whether logged-in users see rooms in the class search (out of scope: decision 8).
- Pages deeper in the faculty sites than "current students", such as Werklund's graduate course schedules.
- The full Access to Information Act text (routine disclosure, public interest override).
