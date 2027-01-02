# Class schedule by room

Research note for roadmap phase 3 ("what class is this room hosting").
Question: which UCalgary sources say what class is in a room and when, can a script read them
without a login, and can a script re-read them every term?

Sources checked 2026-12-10, again 2026-12-17. Rule applied: read only what is public without a login; never use
anyone's university login (roadmap decision 8). Places, not people (decision 4,
replaced on 2026-12-17 by the sourcing rules in `PRODUCT.md`), with one exception since 2026-12-11: course cards name
each section's instructors.

## TL;DR

- **No public source maps this term's classes to rooms, and this looks deliberate.** In 2023, after the
  Waterloo stabbing, most Canadian universities pulled class locations from public view (see
  "Why rooms are hidden"). UCalgary's own public class search shows every section's times but
  leaves the Room column blank for guests.
- **The full schedule** lives in PeopleSoft and Ad Astra, behind the university's Microsoft SSO.
- **Public and useful:** the guest class search (sections, kinds of class, times, no rooms), the
  Coursedog catalog (course details) and the Classroom Search Tool (room facts).
- **Route to rooms:** ask the Registrar's scheduling team (schedule@ucalgary.ca). See "The ask".
  Fallback: an access request for a past term. Do not infer rooms from times, capacities or
  anything else: a guessed room shown as fact breaks decision 5.
- **Past terms are public, up to 2023.** Archived department course lists show a room for most classes.
  They give odds for the building of most classes: good for labs and tutorials, weak for most lectures. See "Guessing the building".

## Sources

| Source | Public without login? | Holds | Re-fetchable each term? |
|---|---|---|---|
| PeopleSoft guest class search ("Class Schedule"), see below | Yes, with a client that keeps cookies | Every section: code, `01-LEC`/`T01-TUT`, days and times, dates, campus, instructor. **Room blank for guests** | Yes, by replaying form posts per term and subject. Brittle |
| Ad Astra, `https://ca.aaiscloud.com/UCalgary/` | No. Every page redirects to `Logon.aspx`, a SAML post to Microsoft SSO | Room booking and scheduling grids: the full room-by-time schedule | n/a |
| PeopleSoft Student Centre and Schedule Builder | No | Sections, times, rooms | n/a |
| Coursedog catalog, `https://calendar.ucalgary.ca/` | Yes | Catalog only (see below) | Yes |
| Classroom Search Tool, `https://www.ucalgary.ca/student-services/calendar-scheduling/general-assignment-rooms/classroom-search-tool` | Yes | Room facts, one page per room: `.../classroom-search-tool/room-<building>-<number>` (e.g. `room-ab-617`) | Yes. Stable URLs |
| PASS schedules (Student Success Centre), PDFs linked from `https://ucalgary.ca/student-services/student-success/learning-support/pass` | Yes | Rooms and times of PASS study sessions for about 20 to 40 first and second-year courses (e.g. `CHEM 203, Monday, 3:00PM - 3:50 PM, ST 130`). Not classes | Yes, but file names change each term. In the app since 2026-12-19: `scripts/fetch_pass.py` |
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
  and to `data/sections/<term>.json`. A term that is over adds only which courses it had, to `data/offered.json`
  (Fall 2024 on, the oldest the search offers; read 2026-12-18 UTC). `restrictions` is empty in every row of both
  terms read, so registration limits are not known.
- Enrolment is not in the results table, only on each section's own page (post
  `ICAction=MTG_CLASS_NBR$<row>` from the results): class capacity, students enrolled, wait list and
  reserved seats. Combined sections (taught together) each show the whole group's total; a section's
  own number is on its line in the group's list. So it takes two requests a section, about an hour a term.
- Fetched by `scripts/fetch_enrolment.py`: every field to `local/peoplesoft/enrolment/<term>/`, main
  campus sections to `data/enrolment/<term>.json`. First read 2026-12-12 (UTC), Winter 2027. Seven lectures
  listed on 2026-12-10 were gone from the search by then (`gone` in the file), so they are not counted.
- It also writes `data/seats/<term>.json` for the course cards: status, seats left, wait list and reserved seats, kept
  apart because the browser fetches all of `data/enrolment/`. A combined section has its own count of people waiting, but
  its seats and wait list size are the group's, so they are null there.
- Since 2027-01-01 nobody has to run it: `scripts/fetch_seats.py` reads each subject again every 6 or 20 hours on GitHub, to the branch
  `data/seats`, and `scripts/build_enrolment.py` makes both files from there (docs/auto-refresh.md).
  Each run is a commit, so the history of that branch is the only record of how seats fill up over a term, for later models: the class
  search shows only the numbers of now. Do not delete, squash or force-push it. A term that is over leaves the branch's files, not its history.
- Final enrolment of the nine past terms the search still offered (Fall 2024 to Fall 2026), read 2027-01-02 UTC: all 20,483 main campus
  sections listed, in `local/peoplesoft/enrolment/<term>/`, every field but instructors. Not in git: a copy is in the private KV namespace
  as `local/past_enrolment.tar.zst` (docs/auto-refresh.md). Nothing reads it yet.
- Daily copies for the waitlist odds (issue #22): from January 10 (the last day to join a waitlist) to 22, 2027, `.github/workflows/waitlist.yml` saves each day's
  Winter 2027 seats and wait lists on the branch `data/waitlist`, one file a day: `seats/2271/<date>.json`. Do not delete that branch.
  `missing` in a file lists the sections that could not be read that day; the run then shows as failed, and the next one that day
  adds them. To run it by hand: `gh workflow run waitlist.yml`. To stop it: `gh workflow disable waitlist.yml`.
  The class search answers GitHub's servers (tried 2026-12-24 UTC). The Registrar clears all waitlists on January 18.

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

## The student's own calendar file

Each student can download their term from My UCalgary (Home, Enrolled Courses, Download Calendar). One real file was read on 2026-12-30:

- **Titles only.** An event has the course's short title, with no code or section, and a place such as "Science Theatres - ST 139", or "OFF-SITE - Web-Based Section".
- **The UID says the class.** `16232812271101-1@intrasee.studentSelfService` is course id `162328`, offering `1`, term `2271`, session `1` (regular), section `01`, meeting `1`. The catalog has the same ids (`sisId`), so `data/courses.json` keeps them.
- **Its name holds the student number.** Never commit one, and never save or show its name.
- **Not seen:** a file with a class outside the regular session, so those session codes are unknown.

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

## Guessing the building

Since 2026-12-17 the app guesses the building, never the room, of some classes (owner's decision: a good guess from past
terms is welcome, a random one is not).

**Source.** `https://contacts.ucalgary.ca/info/<dept>/courses/<term>`, the old department course lists, in the Wayback
Machine (the live site's certificate expired 2025-05-07). Captures up to August 2023 show a room per section; the ones
read from September 2023 on have the column blanked. That gives winter 2015 to winter 2023, fall 2023 for six
departments (art, computer science, electrical engineering, Haskayne, mathematics, social work) and winter 2024 for four
(computer science, English, Haskayne, mathematics), whose lists were archived in May and June 2023.
`scripts/fetch_past_rooms.py` keeps the 547 pages in `local/contacts/`, out of git.

Since 2026-12-26 also (found while looking for real rooms to test `busy.md` on):

- *Four sites the lists above leave out:* Nursing (to winter 2023, under its old numbers, so by subject only), Communication
  and Film (to winter 2024), Architecture and Planning (to winter 2024) and Education (to fall 2019).
- *A copy of the class search from 2017* (`https://github.com/ttoocs/uofc-scraper`, a student's), with rooms for winter 2016 and
  fall 2017, used where a subject has no list of that term. Where both exist they agree: 949 of 949 classes, and 2001 of 2260.
  It names teachers too; only course, section and room are kept.

Main campus classes with a time and no guess went from 414 to 60 (Fall 2026) and from 440 to 66 (Winter 2027). The guesses there were
did not get worse: on the test below the likeliest building is right as often as before, within 0.2 points. The new subjects' own
test is small: right 39% (lectures), 45% (labs) and 34% (tutorials), one of three 62%, 90% and 73%. Two lines of the bar written
before it were missed: tutorials did not beat naming the commonest building (37%, 59 classes), and labs said to be 60% or more were
right 76% of the time against 87% said, 12 of the 14 misses being one course. They are used, each with its odds.

Law rests on one class of fall 2017 and Education has none since fall 2019. A subject with no past from winter 2022 on has odds of
its own, from guesses of the same four terms made from fall 2017, and its card says the latest term known; a guess that goes by 5
other classes or fewer says how many. Guesses with so few behind them, said to be 80% or more, were right 28 times of 34.

**Rule.** `scripts/build_class_buildings.py` states it. In short, the mean of two scores, turned into odds by the test below. One
is a hand rule: a course's share of past classes in a building, weighed with how well such shares held for that building and
kind of class; a course with no past of its own goes by its subject's. The other is a trained model (see "Both together" below). A course the calendar calls "formerly Geology 305" takes that code's past, unless
that code was split into several courses. Each guess keeps its three likeliest buildings. Every guess is shown with its odds, strong or weak (owner's decision, 2026-12-18;
the first version, a day older, hid all below 80%).

**Test.** Past terms (fall 2022 to winter 2024) were guessed from what was known 4 years before each, since most of the
newest rooms are from 2023 and the term shown is Winter 2027. Each term's odds were set from the other terms alone, so no
guess is marked on its own answers. How often buildings given these odds were right, with the number of guesses:

| Odds given | Lectures | Labs | Tutorials and seminars |
|---|---|---|---|
| 10% | 8% of 7539 | 8% of 2012 | 10% of 2164 |
| 20% | 18% of 3084 | 14% of 1202 | 19% of 1221 |
| 30% | none | 45% of 118 | 32% of 265 |
| 40% | 37% of 599 | 31% of 124 | 53% of 159 |
| 50% | 41% of 73 | 41% of 71 | 39% of 318 |
| 60% | 70% of 50 | 78% of 317 | none |
| 70% | 66% of 44 | 58% of 207 | 77% of 108 |
| 80% | 76% of 217 | none | 92% of 374 |
| 90% | 88% of 98 | 94% of 1537 | 72% of 282 |

The same for a subject with no past since winter 2022, by the guesses made from fall 2017:

| Odds given | Lectures | Labs | Tutorials and seminars |
|---|---|---|---|
| 10% | 9% of 10395 | 9% of 3666 | 11% of 3276 |
| 20% | 21% of 753 | 24% of 480 | 23% of 284 |
| 30% | 27% of 1097 | 35% of 272 | 29% of 412 |
| 40% | 39% of 90 | 51% of 326 | 35% of 345 |
| 50% | 61% of 140 | 38% of 240 | 45% of 156 |
| 60% | 56% of 242 | none | 76% of 75 |
| 70% | none | 80% of 108 | 58% of 111 |
| 80% | 83% of 60 | 80% of 1101 | none |
| 90% | 82% of 39 | 95% of 501 | 89% of 566 |

The odds are in tens, as the test is no finer. Nothing says more than 90%. Read the tables with care:

- Tutorials at 80% and 90% were right 83% of the time together, not in that order. Labs at 70% were
  right less often than at 60%. Few guesses land there, and leaving a term out moves the edges between odds.
- Fall 2023 covers six departments only and winter 2024 four. Four terms close together are also a weak stand-in for
  Winter 2027.
- Odds under 5% (right 1% to 2% of the time) are left out here. All counts are under `tested` in `data/class_buildings.json`.

Best odds of the Winter 2027 main campus sections (267 of the lectures at 90% are business):

| Best odds | Lectures | Labs | Tutorials and seminars |
|---|---|---|---|
| 90% | 292 | 580 | 118 |
| 50% to 80% | 223 | 420 | 366 |
| 30% to 40% | 179 | 194 | 206 |
| 20% or less | 814 | 117 | 113 |
| Unknown: no past | 43 | 16 | 7 |

- **Most lectures are weak guesses.** They go to shared theatres that change each term.
- **Business lectures are apart.** Mathison Hall opened in January 2023 and took over half of Haskayne's classes, which broke
  every older guess for them. In winter 2023, 247 of 256 lectures met in Scurfield or Mathison, so the guess is "Scurfield
  Hall or Mathison Hall" for every business lecture. It held for 261 of 261 in fall 2023 and 253 of 253 in winter 2024. It
  has no 4-year test, so its 90% may be too high, and nothing newer than winter 2024 confirms it.
- **Business labs and tutorials** take their model and odds from other subjects' test, as their own past is two terms.
- **What the test cannot see:** a move after 2023. Mathison Hall shows one move can undo a whole faculty's guesses. The
  university's current room list still has teaching labs in EEEL, BI, ES and ST and computer labs in MS, which fits the
  guesses but does not prove them. Compare some with real classes after Winter 2027 starts on January 11.
- **Codes not on the map** (KN, TRA) are kept as the lists write them. KN is last seen in winter 2017. UCQ, the campus in Qatar, is left out.
- **A room "TBA" is no place.** The lists give 950 sections the room "RDC TBA" or "TBCC TBA", 890 of them with no time
  either. They are left out, or CHEM 201 would be guessed to meet in "RDC".

**How good it can get (checked 2026-12-19).** The question was whether more data or a better rule would fix lectures.

- **A reading fault, fixed.** The lists wrap a section's name in a link when it has notes or an outline, and the script
  skipped those: 15,635 of 64,928 sections, 7,429 of them lectures, CHEM 201 and CHEM 203 among them. With them read, the
  test is stricter on tutorials: 23% of tutorial students now have a guess of 60% or more, where 32% had; labs went from
  37% to 51%, and lectures stay at 4% (business apart).
- **Age of the data matters, but not enough.** Terms from fall 2018 to winter 2020, each guessed from older terms, counting
  students (Winter 2027 enrolment of the course). The likeliest building was right, and one of the three likeliest:

  | Newest term known | Lectures | Labs | Tutorials |
  |---|---|---|---|
  | 1 year before | 34% to 37%, 55% to 59% | 79% to 83%, 87% to 94% | 45% to 49%, 66% to 75% |
  | 2 years before | 28% to 32%, 42% to 51% | 72% to 77%, 81% to 87% | 39% to 42%, 57% to 74% |
  | 4 years before | 23% to 27%, 35% to 41% | 66% to 72%, 70% to 76% | 35% to 41%, 42% to 55% |

  So last year's rooms, were they public, would still name a lecture's building about one time in three. More old lists
  cannot fix lectures; only the schedule itself can (see "The ask").
- **Tried and left out.** Mixing a course's past with its subject's and with where classes of its size met (the size from
  Winter 2027 enrolment) was tuned on terms up to winter 2022 and then scored once on fall 2022 to winter 2024: the likeliest
  building was right for 20% of lecture students against 17%, one of three for 42% against 36%. The size of today's rooms
  (`data/room_facts.json`) in place of past sizes did no better. Too small a gain to add class size to the sourcing rules in
  `PRODUCT.md`, which allow a guess only from where a course, subject or school met.
- **A trained model, tried and left out.** A row per section and candidate building, 21 numbers on it (the course's,
  subject's and size's shares of past sections in that building, how long since the course met there, the building's
  share of all classes, how its rooms fit the class size) and no course, subject or building name. Logistic regression
  and boosted trees of two sizes, each scored on fall 2022 to winter 2024 after training only on terms no later than
  the newest one known. Likeliest building right, and one of three, counting students:

  | | Rule in use | Size blend | Trained models |
  |---|---|---|---|
  | Lectures | 17%, 36% | 20%, 42% | 19% to 22%, 43% to 47% |
  | Labs | 73%, 86% | 72%, 87% | 77% to 80%, 87% to 89% |
  | Tutorials | 50%, 63% | 51%, 65% | 53% to 54%, 69% to 70% |

  No lecture model beat the blend on both hits and odds, and most of its gain is class size. Not shipped: a few points,
  for a build dependency, new odds bands and a reason the card could no longer give as "by course" or "by subject".
  **A trap:** trained on terms up to winter 2022, later than the terms known to the test, the larger trees scored 28%
  and 52% on lectures (23% and 47% without class size), against 19% and 43% (17% and 38%) when trained only on terms
  before the known one. Why was not shown, and the stricter run also had fewer terms to learn from. Train only on earlier
  terms. The four test terms have now been scored three times: read a gain of 2 or 3 points as noise. The scripts
  are kept in `local/building-guess/` (`ml.py`), outside the repository.
- **The time of a class says nothing more.** A lecture at the same days and start time as a past section of its course:
  the likeliest building was right for 34% of students one year on against 34% by course alone, and 24% against 26%
  three and four years on. So guessing by section would add no accuracy, apart from breaking the rule below.
- **Students in a building by the half hour,** summed from these guesses and compared with where classes met in fall 2022
  and winter 2023: off by 42% to 45% of the true load over the 25 busiest buildings, and a quiet, steady or busy label was
  right 54% to 55% of the time. Buildings whose use changed after the known terms (PF, TI, HNSC) are missed almost wholly.
  Not built then. Built on 2026-12-26, in another way that passed its test: `busy.md`.
- **Class capacity** was tried on 37 real lectures on 2026-12-26 (`busy.md`): it does not name the building better, so no class's
  guess uses it. What was known before that: the class search gives each section's capacity, and some capacities are
  the seat count of a room: 413 is ST 140 or ST 148, 398 is MFH 162. No term has
  both a capacity and a room: the class search starts at Fall 2024, and the old lists stop at Winter 2024 and carry no
  seats. What could be measured (`ceiling.py`, `biz27.py` and `slice27.py` in `local/building-guess/arena/`):
  - The ceiling, on the tune terms, for the 1870 of 2376 lectures whose room has a seat count in
    `data/room_facts.json`: with a capacity equal to the exact seats of the room a lecture met in, the likeliest
    building was right for 86% of students, against 28% by the rule alone. With rooms up to 15% larger than the
    capacity it was 55%, and with rooms of 0.8 to 1.3 times the capacity 34%. Only an exact match is worth much.
  - Winter 2027 capacities equal the seats of some lecture room or classroom for 88% of lectures. No chance figure
    was worked out for that, and round ones are not the room's: 50, 100, 120, 150, 200 and 300 each have more lectures
    at one time than rooms with those seats.
  - Business lectures, which meet in SH or MTH: the exact match put one of the two first for 22%, against 9% for other
    lectures of the same sizes, and in the first three for 71% against 42%.
  - A capacity of 25 or more that only one building's lecture rooms and classrooms have, with never more such
    lectures at one time than rooms: 61 of 1186 lectures, 12% of lecture students. Of the 38 with a past, 66% met in
    that building before, against 41% for a random course of the same size. Counting every room with a seat count, not
    only lecture rooms and classrooms: 57 lectures, 12% of students, 71% against 40%. That is agreement with old terms
    on few courses, not a test, and the room list is not complete.
  - The Winter 2027 capacity of a course as a filter on terms 5 to 8 years older scored 20% against 27%: a filter on
    a wrong capacity loses to no filter.

  Using it for one class would also break `PRODUCT.md`: a capacity belongs to one section, and a seat count that one room has
  names the room. In the totals of a building or a hall it helps, and names no class (`busy.md`).
- **Three more methods, no gain.** Three were built apart on the tune terms, from past rooms, class times, class
  size and today's room seats, all by course and with no library. Likeliest building right, and one of three:

  | | Tune terms | Fall 2022 to winter 2024 |
  |---|---|---|
  | Rule in use | 27%, 45% | 17%, 36% |
  | Size blend | 27%, 49% | 20%, 42% |
  | Blend with class size as a bell curve, not buckets | 28%, 50% | not run |
  | Blend plus where classes went after the course's past rooms | 28%, 51% | not run |
  | Each group shrunk toward the next (course, course level, subject by size, subject, size, campus), plus each building's trend | 29%, 51% | 20%, 42% |

  Only the best on the tune terms was run on the later terms, once: 19.5% and 42.4% against the blend's 20.2% and
  41.6%. Resampling the 537 courses puts its gain on the likeliest building between -3.2 and +1.5 points. Two findings
  say why. About half of lecture students sit in a building their course never used in the known terms, so no ranking
  of a course's past can reach them. And room clashes do not help: with every other class's true room known, the
  likeliest building was right for 36% on the tune terms, and a version with guessed rooms did no better than the blend.
  The later terms have now been scored four times. The scripts are in `local/building-guess/arena/` (`harness.py` scores
  a method, `BRIEF.md` is the task).
- **The app's rule is better than the "rule in use" rows above, and the size blend does not beat it.** Those rows
  rank a course's buildings by share alone. `scripts/build_class_buildings.py` ranks by tested odds first, which
  weigh in each building's own record. Scored as the app ranks, on the lectures of fall 2022 to winter 2024
  (`ship_eval.py`), the app's rule is right on the likeliest building for 17.8% of students and on one of three for
  39.9%, not 17% and 36%. The size blend was then built into the script and scored the same way:

  | Lectures, fall 2022 to winter 2024 | Likeliest | One of three |
  |---|---|---|
  | The app's rule, ranked by tested odds | 17.8% | 39.9% |
  | The app's rule, ranked by share (the "rule in use" rows) | 16.8% | 35.0% |
  | Size blend, ranked by share | 20.1% | 40.4% |
  | Size blend, ranked by tested odds | 21.2% | 35.3% |

  Against the app's rule, resampling courses: the blend ranked by share gains 2.2 points on the likeliest building
  (-0.2 to +5.0) and 0.6 on one of three (-5.2 to +6.5). Ranked by tested odds it gains 3.4 (0.7 to 6.2) and loses
  4.5 (-9.4 to +0.5). The loss has a cause: the blend names 21 buildings for a lecture where the rule names 3, and
  89% of them have a share under 0.2. All of those fall in the lowest share step, so the building's record orders
  them, not the blend. Not shipped: no gain past noise on both numbers. The patch is kept as
  `local/building-guess/arena/size-blend.patch`. These terms have now been scored about eight times, so do not pick
  a ranking by scoring them again.

**A second rule and a model of our own (2026-12-23).** Labs changed, lectures and tutorials did not. "Both together" below replaced this the same day. Both newcomers go only by
where a course, its subject and the campus's classes of that kind met, never by class size, time or a building's name.

- *Lab rule:* the course's past, filled in the less there is of it from its subject's courses of the same level (300s, 400s),
  then the subject's, then the campus's. A term counts half as much every year. It names only buildings the subject used.
- *Model:* `predict.fit` on five numbers per building: the lab rule's chance, and the share of the course's last term, of the
  course, of the subject and of the campus there. It learns from terms 2 to 4 years after what they are guessed from, none
  later than the term known, as "a trap" above asks.

Both were tuned on fall 2019 and winter 2020 (2 years ahead) and fall 2021 and winter 2022 (4 years ahead). A shorter
half-life for the course's past was the largest gain on labs. The share rule's raw odds as one more number made the model worse
where few past terms were known. The test to pass was written down first: the mean of two errors (the likeliest building wrong,
none of the three right) falls in 95% of redraws by course, and neither hit rate falls. Then fall 2022 to winter 2024 was
scored once, against the share rule as the app ranks it. Likeliest building right, and one of three, counting classes:

| | Share rule | Lab rule | Model |
|---|---|---|---|
| Labs (2313 classes, 429 courses) | 75.3%, 85.9% | **75.4%, 90.1%** | 78.2%, 89.3% |
| Lectures (2667, 1715) | **29.6%, 47.1%** | 29.2%, 52.3% | 30.9%, 51.8% |
| Tutorials and seminars (1694, 413) | **57.6%, 70.5%** | 55.0%, 70.0% | 53.7%, 74.3% |

Gain in the mean of the two, in points, with the range of 95% of redraws. Bold above is what the app used after this test.

| | Lab rule over share rule | Model over share rule | Model over lab rule |
|---|---|---|---|
| Labs | +2.1 (+0.6 to +3.8) | +3.1 (+0.5 to +5.9) | +1.0 (-0.8 to +3.2) |
| Lectures | +2.4 (+1.2 to +3.6) | +3.0 (+1.7 to +4.4) | +0.6 (-0.3 to +1.5) |
| Tutorials and seminars | -1.6 (-4.2 to +1.0) | -0.1 (-1.9 to +1.8) | +1.5 (-0.8 to +4.0) |

- **Labs** take the lab rule. The gain is in the second and third building, not the first. Counting students it is smaller:
  73.3% and 87.1% before, 73.2% and 87.7% after. The model is not surely better than the lab rule, so the simpler one stays.
- **Lectures are a close call, and keep the share rule.** The lab rule names the likeliest building less often, so it fails the
  test as written. The model passes against the share rule but not against the lab rule, which the test asked for. The test did
  not say what to do when the lab rule itself fails. Counting students the model gains 1.8 points on the likeliest building
  (17.8% to 19.6%) and loses 3.6 on one of three (39.9% to 36.3%).
- **Tutorials** keep the share rule. It weighs in each building's own record, and its odds were better too.
- **The limit** is classes that went where their course had not been: 81% of labs, 62% of tutorials and 39% of lectures met in
  a building of the course's known past, and 90% to 98% in one of their subject's.
- The later terms have now been scored about nine times: read a gain of 2 or 3 points with care.

**Both together (2026-12-23).** In use for every kind but business lectures: the mean of the share rule's raw odds and the model's chance.

- *A fault in the older tests.* The share rule's record of each building was learnt from fall 2018 to winter 2020, up to two
  years later than the term it was said to know. The app has no such later terms, so the rule scored better than it is. Here the
  record stops at the term known, as the model's lessons do.
- *Chosen before the test.* The rule, the model, and the two mixed at weights of 0.5, 1 and 2 were compared on fall 2019, winter
  2020, fall 2021 and winter 2022. Equal weights were best or close to it for all kinds. The test to pass, for each kind: by classes
  the mean of the two errors falls in 95% of redraws, and counting students it does not rise.

Scored on fall 2022 to winter 2024. Likeliest building right, and one of three, by classes and counting students:

| | Used before, by classes | Both, by classes | Used before, by students | Both, by students |
|---|---|---|---|---|
| Labs (lab rule before) | 75.4%, 90.1% | **78.9%, 90.4%** | 73.2%, 87.7% | **77.0%, 88.7%** |
| Lectures (share rule before) | 29.5%, 45.7% | **30.7%, 51.6%** | 18.5%, 38.1% | **19.3%, 38.8%** |
| Tutorials and seminars (share rule before) | 55.8%, 69.1% | **55.0%, 73.4%** | 51.1%, 66.1% | **50.7%, 69.2%** |

Gain in the mean of the two, in points, and in the squared error of the odds (Brier, summed over a class's buildings), with the range
of 95% of redraws by course:

| | Hits, by classes | Hits, by students | Odds, by classes | Odds, by students |
|---|---|---|---|---|
| Labs | +1.9 (+0.3 to +4.0) | +2.4 (+0.6 to +5.6) | +0.020 (-0.004 to +0.050) | +0.008 (-0.023 to +0.049) |
| Lectures | +3.5 (+2.7 to +4.4) | +0.7 (-0.8 to +2.2) | +0.036 (+0.031 to +0.042) | +0.020 (+0.010 to +0.030) |
| Tutorials and seminars | +1.8 (+0.5 to +3.1) | +1.4 (-0.2 to +3.1) | -0.002 (-0.024 to +0.018) | +0.035 (+0.014 to +0.057) |

- For lectures and tutorials the gain is mostly in the second and third building. A tutorial's likeliest building is right about as often as before.
- Against the share rule with the later record, which the app cannot have, tutorials gain nothing (+0.1, -1.4 to +1.7) and lectures 2.8 (+1.8 to +3.8).
- The script prints the hand rule, the model and both on every run. Do not tune by it.

**Privacy.** The university removed rooms for safety, so a guess is a building, by course and kind of class, never for one
section. The course card does show it above the sections, which name their instructors and times, and a building's list of
classes opens that card.

## Guessing the usual time

Since 2026-12-19 a course card says when the course usually meets, for each coming term whose schedule is not posted yet.

**Rule.** `scripts/build_course_patterns.py` states it. In short: by course, kind of class and season, on main campus, the days
and start times of the newest term of that season; of several, the one that also ran the term before, and so on back. The card
shows lectures, or the first other kind the course had.

**Test.** Right means one of the course's sections of that kind had exactly those days and start times. Fall 2026 and Winter
2027 were each guessed from the two terms of their season before them, as every guess shown has two or more. The odds shown
start from these rates:

| The guessed time was last seen | Lectures | Labs | Tutorials | Seminars |
|---|---|---|---|---|
| in both of the latest two terms | 74% of 1200 | 69% of 443 | 74% of 264 | 82% of 147 |
| in the latest, not the one before | 55% of 584 | 61% of 143 | 62% of 77 | 63% of 68 |
| only before the latest | 37% of 145 | 20% of 30 | 33% of 9 | 15% of 34 |

- **Only for a term the course runs in.** Of lecture courses with a past in a season, 3908 of 5391 ran in it again.
- **A course with many sections is easier to be right about,** as one section at that time is enough.
- **The rates move between terms.** The two terms are within 5 points of each other for lectures, but up to 19 apart for
  seminars and 22 for tutorials, and the last row but for lectures is too few to trust. All counts are under `tested` in
  `data/course_patterns.json`.
- **Spring and summer borrow fall and winter's odds,** having only two terms each. One term ahead of one, they held for 102 of
  123 and 49 of 60 lectures.
- **Not seen in the test:** fall and winter guesses now have three terms behind them, where the test had two.

**Odds by subject.** Since 2026-12-23 the rate is multiplied by (right + 8) / (expected + 8), over all past guesses for the
subject, expected being what the table's rates give. Some subjects keep their times and some move them: guesses held 195 times
where 153 were expected in KNES, and 40 where 75 were in POLI. Tested on the same two terms, each guess's odds coming from the
other terms only, in tens as shown (Brier score, the average squared error: smaller is better):

| Odds | Brier score | Said 40% | 50% | 60% | 70% | 80% | 90% |
|---|---|---|---|---|---|---|---|
| The table's rates alone | 0.2136 | 37% of 145 | 60% of 387 | 55% of 424 | 72% of 1252 | 73% of 797 | 76% of 71 |
| Raised or lowered by subject | 0.1997 | 55% of 233 | 53% of 324 | 67% of 589 | 65% of 488 | 77% of 794 | 85% of 495 |

The gain is 0.0139 (0.0097 to 0.0181, redrawing courses). On Winter 2027 with only older terms to learn from it is 0.0144
(0.0099 to 0.0199); by kind it is past noise there for lectures and seminars, not for labs and tutorials. The 8 was chosen on
the terms to Summer 2026. A trained model given these odds and how common the slot is came to 0.1999, no better, so it is not used.

**Other ways to pick the time, tried 2026-12-23, not used.** Both were tuned on the terms to Summer 2026, then scored once on
the 3144 guesses of Fall 2026 and Winter 2027:

| | Lectures | Labs | Tutorials | Seminars | All | Against the rule in use |
|---|---|---|---|---|---|---|
| Rule in use | 65.5% | 64.9% | 70.3% | 67.5% | 66.1% | |
| Its ties broken by the course's other seasons, then by how common a slot is | 65.5% | 65.6% | 71.4% | 67.5% | 66.3% | +0.3 points (-0.3 to +0.8) |
| Trained model on the same facts | 64.1% | 64.0% | 69.4% | 65.5% | 64.8% | -1.3 points (-2.1 to -0.5) |

On the days alone the rule in use is right for 81.7%, on the start time alone for 71.8%. Little is left to win by picking
better: 1928 of the 3144 had one slot to choose from, and a perfect pick among the season's past slots would be right for
71.4%, as the other classes moved to a time new for the season. Slots from the course's other seasons raise that only to 73.2%.
`prove()` in the script prints the test. On 2026-12-26 the department lists of 2015 to 2024 were tried as more past terms: 66.5% (+0.4,
0.1 to 0.8), under the 1 point asked for beforehand. The 165 courses they would add would be right for 13% of the lectures and none of
the 21 labs. Not used.

## Dead ends checked 2026-12-17

- Four Fall 2026 outlines (CPSC 231, CPSC 355, PHYS 211, PHYS 303): lecture times, no room or building.
- `https://iqst.ucalgary.ca/education/` lists quantum courses with a location column, says a search result; the
  page answers 403 to scripts, so what the column holds is unknown.
- The "current students" pages of Law, Haskayne, Nursing, Kinesiology, Werklund, SAPL and Schulich link no
  timetable with rooms: each sends students to the same guest class search. Law's own timetables are on its
  SharePoint, says a search result.

## Dead ends checked 2026-12-19

Looked for where classes have met since 2023, to guess lectures from newer terms. None found that names a lecture's
building, so the guess stays on lists three and four years old.

- 60 Faculty of Science outlines of Fall 2025, Winter 2026 and Fall 2026 (57 of lectures, 3 of labs), spread over its
  ten departments (the links of `data/outlines.json`; copies in `local/outlines/`): none names a lecture room on main
  campus. The building codes in 26 of them are the department's office in the letterhead (ICT 602, MS 476, EEEL 445,
  ES 118) or an instructor's. One names a class location, at Foothills (NEUR 543, "HSC G750"), and BCEM 393 names its
  lab rooms (BI 117, BI 136).
- 32 outlines of other faculties, Fall 2025 and Winter 2026: no building code in the text of any. SAPL
  (`https://sapl.ucalgary.ca/current-students/resources/course-outline-directory`, 10 read) leaves "Classroom:" empty or
  blacked out; Werklund undergraduate (13) and Cumming's health sciences (9) say to check the student portal or D2L.
  One room turned up outside the outlines: a Haskayne page gives SH 117 for the ENTI 625 block week of August 2025.
- The School of Creative and Performing Arts kept its own copy of the old course lists, and the Wayback Machine holds
  its Fall 2024 and Winter 2025 ones (`https://scpa.ucalgary.ca/manageprofile/courses/f24`, captured 2024-05-22): the room
  column is blank in all 145 rows of Fall 2024, as in the lists captured since late September 2023. Other departments'
  hosts were not listed: the archive's search of the whole domain timed out.
- The 11 Arts departments looked at post no outlines: each page says outlines are in D2L.
- Schulich's block schedules for 2025-26 and 2026-27 give course, block and time, no room.
- The class search files in `local/peoplesoft/` (ten terms from Fall 2024) hold no building or room in any field.

## Not checked

- Whether logged-in users see rooms in the class search (out of scope: decision 8).
- Werklund's graduate course schedules, Haskayne and Kinesiology outlines (no public list found), and the 160 or so
  archived pages of single courses from mid-2023.
- The full Access to Information Act text (routine disclosure, public interest override).
