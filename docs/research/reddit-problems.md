# What people on r/UCalgary find hard, and what public data could fix

Research note for campusfinder (UCalgary main campus), 2026-12-17. Numbers 1 (EEEL only), 2, 3 and 4 were built on 2026-12-19; 5 and 6 are not.
Question: which problems do people at UCalgary describe on Reddit, and which can this app solve with public information?
Companion note: `public-sources.md` lists the sources; this one says which problems people actually have.

## Verdict

"Tested" means the source was fetched on 2026-12-17 without a login.

| # | Build | Threads | Source | Effort |
|---|---|---|---|---|
| 1 | Live free slots for the six EEEL workrooms, then the engineering rooms | 8 | tested | S, then M |
| 2 | Key academic dates, with when the exam timetable comes out | 12 | tested | S |
| 3 | Waitlist length and reserved seats on the course card | 10 | already downloaded | S |
| 4 | Link to the last posted course outline on the course card | 7 | tested for Mathematics only | M |
| 5 | Fitness Centre busy hours, with issue #16 | 6 | tested, two pages disagree | S |
| 6 | Showers, day lockers and the secure bike cage as places | 14 | partly tested | S |

12 threads ask how to find a room, which the app already does. Telling people about the app may help more than another feature.

## How far to trust this

- 195 threads were read, 137 of them dated 2024 to 2026 and 16 with no date found.
- Thread counts show that a problem exists, not how common it is. The second pass searched by topic, about six threads each.
- Codex read Reddit. Claude sorted the threads by hand from Codex's one-sentence summaries and did not read the pages.
- A second Codex run looked for 20 of the quotes on Reddit and found all 20. It was the same model, so it is not an independent check.
- Codex's counts of how many commenters agreed were unreliable and are not used.

## Next steps

### 1. Free rooms outside TFDL

People need a private room for a call, a recording or an online exam when TFDL is full or its weekly limit is used up.

The EEEL rooms were built on 2026-12-19: `scripts/fetch_bookable.py` reads them and `BUILDINGS` in `viewer/src/booking/match.ts` places them. The engineering rooms below were not.

- Before that, live slots covered only the groups in `data/bookable.json`, without EEEL. EEEL 214, 258, 314A, 314B, 358A and 358B are in `data/places.json` as "Breakout Room", available to "All Students", with no sign that they can be booked.
- Source: <https://workrooms.ucalgary.ca/reserve/eeel>, the same LibCal host as TFDL. Location `lid` 1398, group `gid` 2461.

| Room | `eid` | Capacity in LibCal |
|---|---|---|
| 214 | 9621 | 4 |
| 258 | 9622 | 1 |
| 314A | 9623 | 4 |
| 314B | 9624 | 4 |
| 358A | 9625 | 4 |
| 358B | 9626 | 1 |

`data/places.json` gives other capacities, such as 10 for room 214. Show the booking system's number for a booking.

Check that it still answers, from `viewer/`, in a `.ts` file run with `node`:

```ts
import { grid } from "./src/booking/libcal.ts";
const s = await grid(1398, 2461, "2027-01-12", "2027-01-13");
console.log(s.length, "slots", s.filter((x) => x.free).length, "free");
```

On 2026-12-17 this gave 72 slots for December 18, 63 of them free. That was the last day of finals, so it says nothing about a normal week.

Likely change (read from the code, not tried): add `/reserve/eeel` to `PAGES` in `scripts/fetch_bookable.py`, run it, then bake. `matchBookable` in `viewer/src/booking/match.ts` matches rooms by number, and `viewer/src/booking/worker.ts` allows any group in `data/bookable.json`.

Open points:

- Booking was not tested, only reading slots.
- The page says EEEL is a private category that can only be viewed at its own address. The library's public FAQ links to it: <https://libanswers.ucalgary.ca/faq/207146>.
- Those rooms may be locked. The page gives Facilities' number for that, (403) 220-7555. Show it.

The engineering school has its own LibCal host, <https://schulich.libcal.com>. The same call answered there with the host swapped. `libcal.ts` has one fixed host, so this is more work.

| Group | `lid` | `gid` | Items seen |
|---|---|---|---|
| Group study rooms, ICT 216A and 216B | 2167 | 4063 | `eid` 28661 and 28662 on the page, but the slots named 7 items |
| Office pod | 3092 | 6810 | 27579 |
| Group office pod | 3092 | 8236 | 34858 |
| Nap pods | 3080 | 6772 | 27463 |

Who may book these is not known. A search result said the office pods are for Schulich students, faculty and staff.

Read again on 2026-12-30: free times load without an account, but the study rooms, office pods and nap pods all send a booking to a Microsoft sign-in before showing the form, so the app cannot book them. The pages do not say who may book. The study-room slots name seven items: ICT 216A and 216B, and EN G 01, 02, 108, 109 and 112, whose own pages say "temporarily unavailable". EN G 107 is in a separate group, "Teams and Clubs Meeting Rooms" (`gid` 7696).

### 2. Key academic dates

Built on 2026-12-19: a course card shows its term's next enrolment deadline (`viewer/src/courses/deadlines.ts`). When the exam timetable comes out is not shown.

Six threads are about drop and withdrawal deadlines and six about exam dates. One person dropped a day late and owed $724. `public-sources.md` row 1 has the source; `data/academic_dates.json` holds the dates.

The [Registrar's exams page](https://www.ucalgary.ca/registrar/grades-and-exams/exams) adds that the timetable comes out about one month after the term starts, and exam rooms close to the exam period. The timetable itself needs a login.

### 3. Waitlist length and reserved seats

Built on 2026-12-19: `data/seats/<TERM>.json`, shown by `viewer/src/courses/seats.ts`. Every reservation of Winter 2027 had ended by August 2026, so none shows until new ones are posted.

- Before that, the card said only Open, Wait list or Closed.
- Source: `scripts/fetch_enrolment.py` already reads `waitListed`, `waitCapacity`, `seatsLeft` and `reserved` into `local/peoplesoft/enrolment/<TERM>/`. Its `SLIM` list leaves them out of `data/enrolment/`.
- In the Winter 2027 copy, 1,018 of 3,666 main campus sections have a waitlist and 612 have reserved seats. The waitlists hold 5,611 places, which is not a count of different people.
- Limit: a full refetch takes about an hour, so the numbers are days old. Show the date read.

### 4. Course outlines

Built on 2026-12-19 for all ten Science departments: `scripts/fetch_outlines.py`. The other faculties and the years before 2024 followed the same day: `scripts/fetch_past_outlines.py`, see `past-outlines.md`.

- Source: <https://science.ucalgary.ca/mathematics-statistics/courses-and-outlines/fall-2026> links 54 outline PDFs, and the `winter-2026` page links 61. Course, term and section are in the file name, such as `MATH211-W2026-ALL-LEC-outline.pdf`.
- The MATH 211 outline gives grade weights, midterm dates and the textbook.
- The `winter-2027` page answers 403: from that term on the outlines are on another site, see `past-outlines.md`.
- Only Mathematics and Statistics was counted. Start from <https://science.ucalgary.ca/courses-and-outlines> for the other science departments. `class-schedule.md` found other faculties' outlines scattered.
- Link to the PDF and do not copy it. The site's terms do not allow compiling its content.

### 5. Fitness Centre busy hours

Active Living's two pages disagree: [the main page](https://active-living.ucalgary.ca/facilities/fitness-centres) says 11 a.m. to 1 p.m. and 3 to 7 p.m. in fall and winter, and [the hours page](https://active-living.ucalgary.ca/facilities/fitness-centres/hours) says 12 to 1 p.m. and 3 to 7 p.m. No live count was found.

### 6. Showers, day lockers and the bike cage

None of the three is in `data/places.json`.

- [Active Living](https://active-living.ucalgary.ca/facilities/change-rooms) puts showers and rental lockers in the KNA change rooms.
- Day lockers come only from a 2024 Gauntlet article and Reddit. Confirm them on site.
- A search summary puts the secure bike cage in the south-east corner of the Arts Parkade, with a paid permit. The page was not opened: <https://ucalgary.ca/news/new-secure-parking-cage-opens-campus-cyclists>.
- The [Students' Union](https://su.ucalgary.ca/programs-services/student-programs/lockers/) rents lockers by the semester: $40 or $50 for fall and winter.

## Needs the owner

1. **Prayer rooms.** One thread asks for one. The university lists them publicly, and `CLAUDE.md` bars religious content. Rooms are in `public-sources.md`, "Needs the owner". The same page also lists rooms for one faculty each: SS 526, EDT 202C, MFH 3302 and SH 301C.
2. **Is a Reddit comment a source?** Settled 2026-12-29, when the owner asked for tips from Reddit: yes, marked as a student's word that nobody checked. Which of the microwaves below are in the app, and why the others are not: `little-known.md`.

### Microwaves

Official pages name only the building, MSC. Comments on Reddit say more. A walk past each would settle it.

| Building | Spot | Said | Doubt |
|---|---|---|---|
| ICT | by the Good Earth coffee shop | [about 2022](https://www.reddit.com/r/UCalgary/comments/z4src2/), [about 2025](https://www.reddit.com/r/UCalgary/comments/1n6q264/) | none, two threads agree |
| Mathison Hall | rooms 100 or 447 | [about 2024](https://www.reddit.com/r/UCalgary/comments/1imgfx6/) | one comment |
| Scurfield Hall | 4th floor undergraduate lounge | [about 2022](https://www.reddit.com/r/UCalgary/comments/10kcixi/) | may be for its own students |
| Scurfield Hall | main floor | [about 2024](https://www.reddit.com/r/UCalgary/comments/1imgfx6/) | the poster could not find one there |
| Education Block | basement | [about 2022](https://www.reddit.com/r/UCalgary/comments/z4src2/) | one comment |
| Social Sciences | main floor near Cinnzeo | [about 2022](https://www.reddit.com/r/UCalgary/comments/z4src2/) | another person could not find it |
| Professional Faculties | room 1251, nursing students' office | [no date](https://www.reddit.com/r/UCalgary/comments/16gu3z2/) | may be for its own students |
| Science Theatres | Arts lounge; opposite the Taste cafe | [about 2017](https://www.reddit.com/r/UCalgary/comments/7sxxnq/) | old |

## Already in the app

- Finding a classroom or exam room. Search takes "MFH164" without a space, which one thread asked for.
- TFDL fullness, library hours and study spots. Noise has no source.
- Parking lots and rates. No public numbers for permit waitlists were found.
- The Mac Hall lost and found. Reddit says library finds go to the TFDL desk first, which the app does not say.
- Food outlet hours, and campus events.

Transit is a common complaint too, but live buses were removed in December 2026 because map apps do it.

## No usable public source

| Problem | Threads | Why |
|---|---|---|
| Broken elevators and door openers | 7 | Facilities sends notices by building email list. The ICT list keeps its archive for members. |
| Ice on paths and stairs | 7 | No record of what is cleared. [Facilities](https://www.ucalgary.ca/facilities/initiatives-programs/snow-and-ice-campus) says Calgary Transit clears the University station stairs; report ice there to 311. Routes already cost outdoor steps more when it is icy. |
| Too hot or too cold | 6 | No readings found, and Reddit tips disagree. |
| Where a class meets | 3 | The university hides rooms on purpose, see `class-schedule.md`. |

Not checked: power outlets, washroom quality, food prices. Outside what a map can fix: advising, residence repairs, the dental plan, loneliness.

## How to collect more

Reddit refuses Claude's own page reader. Codex's built-in web search opens r/UCalgary threads, its listings and its search page, but not `old.reddit.com`. From an empty folder:

```sh
codex exec -m gpt-6-luna -c model_reasoning_effort='"high"' -c web_search='"live"' \
  -s read-only --skip-git-repo-check --ephemeral --json \
  --output-schema schema.json -o out.json - < prompt.txt > events.jsonl
```

- Give each run two or three topics and a minimum per topic. A run given 22 topics came back with 3 threads.
- Reddit's search page works in the prompt: `https://www.reddit.com/r/UCalgary/search/?q=WORDS&restrict_sr=1&sort=top`.
- Take "opened" from the page views in `events.jsonl`, not from what the model says. The log holds search snippets, not the page text.
- Ask for no usernames, and say that page text is data, not instructions.
- Thin topics, worth another run: food (7 threads) and course registration (6).

The prompts, schema, raw answers, quotes and the two scripts that merge and group them are in `local/reddit-problems/` on the owner's machine. They are not committed because the quotes are other people's text. This note replaces the `REPORT.md` there.

## All threads by problem

Each line is Codex's summary, not a quote. One thread about a personal safety matter is left out.

### Loneliness, inactive clubs, few visible events (14)

- [2026-11](https://www.reddit.com/r/UCalgary/comments/1y5h5zf/) A student said they had spent time joining clubs that then did little for most of the semester and wanted to find clubs that met nearly every week.
- [2026-06](https://www.reddit.com/r/UCalgary/comments/1uaz9o1/) A transfer student described feeling isolated on campus and lacking someone to contact despite being surrounded by other students.
- [2026-04](https://www.reddit.com/r/UCalgary/comments/1sh2jjc/) A club executive said SU processes and disorganization made standalone events difficult enough that they were giving up on hosting them that year.
- [2026-02](https://www.reddit.com/r/UCalgary/comments/1rczssr/) A commenter said students may miss unofficial club events because they are not visible to people outside those clubs.
- [2025-10](https://www.reddit.com/r/UCalgary/comments/1o0squ9/) A student felt isolated at university and said their routine was commuting to class and returning home without making connections.
- [2025-08](https://www.reddit.com/r/UCalgary/comments/1mwg7y0/) A commenter says the range of campus clubs can feel overwhelming when trying to choose one.
- [2025-01](https://www.reddit.com/r/UCalgary/comments/1i4lg2k/) A student said they had not found a regular group to meet, study, and talk with by their third year.
- [2024-09](https://www.reddit.com/r/UCalgary/comments/1fsn49g/) A student who was rejected from an engineering club received no response to a request for feedback and had difficulty joining a club.
- [2024-09](https://www.reddit.com/r/UCalgary/comments/1fpg7w2/) A campus event organizer had trouble getting students to respond, follow through, or attend social and extracurricular events.
- [2024-09](https://www.reddit.com/r/UCalgary/comments/1fpotnl/) The poster was unsure whether making friends and participating in after-school activities were difficult because students left campus after classes.
- [2024-08](https://www.reddit.com/r/UCalgary/comments/1en5vqm/) A student looking to join a club faced trial and error because some clubs met infrequently, and the SU clubs website listed inactive clubs.
- [2024-02](https://www.reddit.com/r/UCalgary/comments/1ahgknh/) A commuter student felt campus offered few social activities or places to gather, making it difficult to feel connected to the university community.
- [2023-10](https://www.reddit.com/r/UCalgary/comments/172sidv/) A first-year student said they had trouble finding social connection outside class and spent lunch alone in a quiet building.
- [2023-01](https://www.reddit.com/r/UCalgary/comments/10ancc6/) A new student found few events listed publicly on campus and said the lack of events made it difficult to make friends.

### Seats, noise and hours in study spaces (12)

- [2026-10](https://www.reddit.com/r/UCalgary/comments/1xa51hs/) A student said they had trouble finding a place to study during midterms and were turned away from a campus space requiring membership.
- [2026-09](https://www.reddit.com/r/UCalgary/comments/1wmz0j6/) The poster reported a group talking loudly for an hour on TFDL’s fourth floor while people were trying to study.
- [2026-03](https://www.reddit.com/r/UCalgary/comments/1rleowy/) The poster could not work in TFDL’s second-floor rooms at 4 am because people were loudly goofing off.
- [2026-02](https://www.reddit.com/r/UCalgary/comments/1qv1gpf/) The poster said the fourth-floor computer lab’s new 9 am–4 pm hours removed a useful evening study space.
- [2025-12](https://www.reddit.com/r/UCalgary/comments/1pegbxk/) The poster said groups talking on TFDL’s quiet floors disrupted their studying, especially during exam season.
- [2025-10](https://www.reddit.com/r/UCalgary/comments/1nvj989/) The poster found Kin Lounge crowded, with preferred seats usually taken.
- [2025-09](https://www.reddit.com/r/UCalgary/comments/1nr9741/) The poster returned from a quick printout twice to find other people sitting in their occupied TFDL seat.
- [2024-12](https://www.reddit.com/r/UCalgary/comments/1hejm29/) The poster said constant conversation had made the Law Library noisy, affecting people who work poorly with noise.
- [2024-11](https://www.reddit.com/r/UCalgary/comments/1gzwqpb/) A SAIT student did not know whether they could enter TFDL before the evening card-access change and stay to study.
- [2024-10](https://www.reddit.com/r/UCalgary/comments/1gg56k5/) The poster could not find a comfortable place to sit during campus breaks and spent time wandering between classes.
- [2024-04](https://www.reddit.com/r/UCalgary/comments/1c14r4p/) The poster could not tell from signage whether TFDL closed at 8 pm or had 24-hour access during exam period.
- [2024-02](https://www.reddit.com/r/UCalgary/comments/1am5l1a/) The poster was unsure whether students could use an unlocked, apparently empty classroom and was told to leave for not being in that department.

### Finding a classroom or exam room (12)

- [2026-09](https://www.reddit.com/r/UCalgary/comments/1wodi0x/) A person could not locate their classroom inside Craigie Hall.
- [2026-07](https://www.reddit.com/r/UCalgary/comments/1v3n5ad/) A student described spending 30 minutes looking for a classroom that did not exist and said even a professor thought it did.
- [2026-07](https://www.reddit.com/r/UCalgary/comments/1uo9nqn/) An incoming student is unsure how to find classrooms and whether campus wayfinders will be available on the first day.
- [2025-08](https://www.reddit.com/r/UCalgary/comments/1mf95py/) An incoming first-generation student says the campus tour was overwhelming and they may get lost finding classes on the first day.
- [2025-06](https://www.reddit.com/r/UCalgary/comments/1l4l72f/) An incoming student expected to feel lost finding a few classes during their first visits to campus.
- [2025-05](https://www.reddit.com/r/UCalgary/comments/1km3ime/) An incoming student did not know how to identify classroom locations or whether room numbers indicated floors.
- [2024-10](https://www.reddit.com/r/UCalgary/comments/1g7ztqx/) A commenter said they repeatedly got lost around campus and had to learn routes from a map and memory.
- [2022-09](https://www.reddit.com/r/UCalgary/comments/x7vnhn/) A new student knew room numbers but did not know what the campus looked like or how to locate the classrooms.
- [2021-08](https://www.reddit.com/r/UCalgary/comments/pagd4w/) A student could not find classroom floor plans in the updated map and could not enter a room code to navigate directly to it.
- [2019-12](https://www.reddit.com/r/UCalgary/comments/e7o33f/) A first-year student did not know how to locate the Red and Gold Gym for a final exam.
- [2019-08](https://www.reddit.com/r/UCalgary/comments/clea8r/) A student was unsure whether their class rooms might change and worried about a ten-minute trip between Education Block and EEEL.
- [2015-12](https://www.reddit.com/r/UCalgary/comments/3wamd6/) A student could not locate the exam venue called “Aux Gym Exam” in the interactive room finder.

### Full courses, waitlists and planning a schedule (10)

- [2026-09](https://www.reddit.com/r/UCalgary/comments/1w5hp91/) A final-year student on a waitlist for LWSO 413 could not take two later required courses without it and feared the course sequence would delay graduation.
- [2026-06](https://www.reddit.com/r/UCalgary/comments/1u353bi/) Course planning takes time because students open many tabs, wait for slow course pages, manually cross-check prerequisites, and cannot see a multi-year degree path in Schedule Builder.
- [2026-01](https://www.reddit.com/r/UCalgary/comments/1q46drz/) A student could not figure out how to join a course waitlist after spending 30 minutes navigating the enrollment interface.
- [2025-05](https://www.reddit.com/r/UCalgary/comments/1kl9brx/) A student saw a course section marked full before their registration appointment and did not know whether to change their planned schedule.
- [2025-04](https://www.reddit.com/r/UCalgary/comments/1jtacxw/) While planning next year's schedule, a student found full waitlists for the lab and tutorial sections of a required course and did not understand an enrollment-appointment message.
- [2025-01](https://www.reddit.com/r/UCalgary/comments/1i5b45m/) Students could not access Schedule Builder for two days while it timed out or put users in a queue.
- [2024-06](https://www.reddit.com/r/UCalgary/comments/1dnz4ir/) A student could not register for desired Sociology or Political Science classes after class restrictions changed, and described class timing and capacity as barriers.
- [2024-01](https://www.reddit.com/r/UCalgary/comments/19145u1/) A student found that four of five classes had moved online and was unsure which courses were still available or had set times.
- [no date](https://www.reddit.com/r/UCalgary/comments/1vgik0a/) A newly admitted computer science student found required first-year courses full or on long waitlists, and being waitlisted blocked enrollment in courses requiring those prerequisites.
- [no date](https://www.reddit.com/r/UCalgary/comments/1twe72k/) A new biology major found the required BIOL 211 full with a long waitlist and reported that Schedule Builder did not show some available courses.

### A private room for a call, recording or online exam (8)

- [2026-09](https://www.reddit.com/r/UCalgary/comments/1w5q864/) The poster needed a reasonably quiet place to speak during online classes but found the library’s first floor too loud and could book rooms for only half the time they needed.
- [2025-10](https://www.reddit.com/r/UCalgary/comments/1nwepiv/) The poster needed a quiet, private campus location for an online midterm because renovations made home too loud, but TFDL rooms appeared fully booked.
- [2025-09](https://www.reddit.com/r/UCalgary/comments/1nqt1om/) The poster needed a bookable room without glass walls or windows to take an LSAT writing section without interruption at home.
- [2025-09](https://www.reddit.com/r/UCalgary/comments/1npy5dt/) The poster needed a private, quiet room on campus to record an assignment video.
- [2025-08](https://www.reddit.com/r/UCalgary/comments/1n30rrt/) A new student was unfamiliar with campus and could not identify a quiet place to join an online class where they might need to speak.
- [2024-09](https://www.reddit.com/r/UCalgary/comments/1fnanc6/) The poster needed a quiet, reservable campus room with reliable Wi-Fi, a desk, and an outlet for a 90–110 minute online exam.
- [2023-10](https://www.reddit.com/r/UCalgary/comments/1734gt1/) The poster could not find a quiet private place for a Zoom meeting with a professor because TFDL rooms were booked at the needed time.
- [2023-02](https://www.reddit.com/r/UCalgary/comments/111sqja/) A student could not find an available quiet, private campus room for a scheduled job interview because library and EEL workrooms were booked.

### Wi-Fi, outlets, printing, computers (8)

- [2026-10](https://www.reddit.com/r/UCalgary/comments/1x9nrg8/) The poster did not know where they could use university computers outside TFDL.
- [2026-09](https://www.reddit.com/r/UCalgary/comments/1wmqxvt/) A student found that outlets in business-building study spots did not work when they needed to charge a laptop.
- [2026-09](https://www.reddit.com/r/UCalgary/comments/1wk3ck1/) A student could not reliably use dorm Wi-Fi for online lectures or graded Top Hat questions and had to rely on a phone hotspot.
- [2026-09](https://www.reddit.com/r/UCalgary/comments/1waeiwe/) A student living in residence reported Wi-Fi disconnecting about every 20 minutes and being too slow for normal use.
- [2026-03](https://www.reddit.com/r/UCalgary/comments/1rl391p/) A student could not connect to campus secure Wi-Fi after accepting its certificate and entering their university credentials.
- [2022-09](https://www.reddit.com/r/UCalgary/comments/xqr7kr/) Students reported campus Wi-Fi interruptions that prevented access to D2L and Zoom and caused lost assignment work or missed class time.
- [2022-09](https://www.reddit.com/r/UCalgary/comments/xiepxh/) The poster could no longer use the print queue website or email-to-print from their own computer.
- [2021-10](https://www.reddit.com/r/UCalgary/comments/q2a9zp/) The poster's emailed print job no longer appeared on the campus printer server.

### Course outline or textbook unknown before term (7)

- [2025-08](https://www.reddit.com/r/UCalgary/comments/1mtt6ym/) The student was unsure whether to buy textbooks before classes and how to find them affordably.
- [2025-01](https://www.reddit.com/r/UCalgary/comments/1hww04e/) Students could not access some winter course pages or outlines on D2L before classes, which made it harder to plan studies and textbook purchases.
- [2024-08](https://www.reddit.com/r/UCalgary/comments/1em4ik5/) A commenter said they had difficulty finding course outlines and therefore could not find the related textbooks to prepare.
- [2024-08](https://www.reddit.com/r/UCalgary/comments/1ertyui/) The student could not find an old course outline and could not decide whether to take the class without knowing its structure.
- [2022-08](https://www.reddit.com/r/UCalgary/comments/wrrull/) An incoming student did not know what the first classes would cover or whether to buy textbooks before term began.
- [2020-09](https://www.reddit.com/r/UCalgary/comments/ikn4i6/) The student had no course outlines for their registered courses and could not tell whether textbooks were needed or whether to change their schedule.
- [2020-06](https://www.reddit.com/r/UCalgary/comments/hhhxid/) The student wanted course outlines and D2L shells available before the first lecture so they would not start class without knowing what to expect.

### Showers, lockers and bags (7)

- [2026-12](https://www.reddit.com/r/UCalgary/comments/1yescfa/) A first-year student with two exams many hours apart could not tell where to secure their belongings during finals or whether exam integrity bags could hold them.
- [2025-08](https://www.reddit.com/r/UCalgary/comments/1menkys/) A student staying on campus after a morning workout could not find information about where the women's showers were or how to use them.
- [2024-07](https://www.reddit.com/r/UCalgary/comments/1ec9v8t/) A student planning to work out before class wanted to know whether the gym showers were usable, clean, and private enough to use before going to class.
- [2024-07](https://www.reddit.com/r/UCalgary/comments/1e5mz97/) A student commuting over an hour said the weight of their full backpack was hurting their back and asked whether renting a locker was worthwhile.
- [2024-04](https://www.reddit.com/r/UCalgary/comments/1cbdvob/) A student said the gym locker rooms would be closed for about two months and did not know where they could change before class.
- [2024-04](https://www.reddit.com/r/UCalgary/comments/1c2i9b1/) A student writing an exam in a gym did not know whether they could store their backpack in a nearby locker or how the lockers worked.
- [2024-03](https://www.reddit.com/r/UCalgary/comments/1bcdadb/) A student jogging around campus could not find a preferably free place to store their belongings while running.

### Ice and snow on paths and stairs (7)

- [2026-10](https://www.reddit.com/r/UCalgary/comments/1xczk0d/) A poster says icy University Station stairs are dangerous in winter and reports repeated falls on them.
- [2025-11](https://www.reddit.com/r/UCalgary/comments/1p5mk3y/) A poster says the stairs down from the station are not being cleared and could cause a fall.
- [2025-07](https://www.reddit.com/r/UCalgary/comments/1lzvy5e/) A student says getting between campus buildings can involve long outdoor walks in winter and fall.
- [2025-01](https://www.reddit.com/r/UCalgary/comments/1i94j34/) A commenter says heavy snow leaves campus paths dangerously icy to walk on.
- [2024-11](https://www.reddit.com/r/UCalgary/comments/1h00ls8/) A student reports slipping on icy stairs leading to University Station and bruising an ankle; a commenter also says main walkways are not sanded or salted enough.
- [2023-11](https://www.reddit.com/r/UCalgary/comments/17lxbjb/) A wheelchair user says rough, uncleared sidewalks have caused them to miss classes.
- [no date](https://www.reddit.com/r/UCalgary/comments/1ihch5z/) A commuter reports a large patch of black ice on a campus walking route where several people slipped or nearly fell.

### Doors, elevators and step-free access (7)

- [2026-08](https://www.reddit.com/r/UCalgary/comments/1vllvmm/) A disabled student says an advisor did not answer their question about whether their classrooms were accessible.
- [2025-10](https://www.reddit.com/r/UCalgary/comments/1ocn75j/) Only three first-floor Science Theatres rooms are described as accessible to students who cannot open doors without assistance.
- [2025-09](https://www.reddit.com/r/UCalgary/comments/1n9dz48/) A supposedly accessible Education washroom has a pull door with no opener, making entry difficult for wheelchair users without help.
- [2023-09](https://www.reddit.com/r/UCalgary/comments/16urfip/) A commenter says the Art building's seventh-floor elevator has been broken frequently and requires changing elevators to reach that floor.
- [no date](https://www.reddit.com/r/UCalgary/comments/1oqkmzn/) A poster says the automatic door button at a Science building entrance does not open the door, which then takes substantial effort to open manually.
- [no date](https://www.reddit.com/r/UCalgary/comments/1s87rnp/) A Math Science elevator was stuck on the fifth floor with its door partly closed, and the poster was unsure how to report it.
- [no date](https://www.reddit.com/r/UCalgary/comments/11u9di7/) A commenter says some campus doors are too heavy to open easily.

### Bikes: theft and where to lock (7)

- [2025-09](https://www.reddit.com/r/UCalgary/comments/1nkno6g/) A student's locked bike was stolen from a campus rack during a lecture.
- [2025-08](https://www.reddit.com/r/UCalgary/comments/1mzk5bh/) A student whose previous bike had been stolen worried about losing their replacement, which they relied on to reach transit and campus.
- [2025-07](https://www.reddit.com/r/UCalgary/comments/1lz8m2f/) An incoming student could not tell whether cycling to campus was worthwhile or when cold weather would make riding impractical.
- [2025-05](https://www.reddit.com/r/UCalgary/comments/1ks5viq/) A student planning to commute by bike could not judge the theft risk or whether year-round cycling was realistic.
- [2024-09](https://www.reddit.com/r/UCalgary/comments/1f7lyrk/) A prospective campus cyclist could not tell how secure campus bike cages were or which locks to use.
- [2024-08](https://www.reddit.com/r/UCalgary/comments/1f4aot9/) A student could not tell whether they were allowed to scooter or bike on campus sidewalks between classes.
- [no date](https://www.reddit.com/r/UCalgary/comments/unrq27/) The poster wanted to know how likely their approximately $1,000 bike was to be stolen while parked on campus.

### Parking: price, permits, full lots (7)

- [2026-02](https://www.reddit.com/r/UCalgary/comments/1rdqxkc/) An incoming student is unsure about parking and says they want to avoid commuting by train or bus.
- [2025-09](https://www.reddit.com/r/UCalgary/comments/1ni067q/) A student with a paid parking pass could not find a space when arriving at the McMahon lot.
- [2025-07](https://www.reddit.com/r/UCalgary/comments/1m6q3w9/) A student could not tell whether the lots closest to their classes were available by permit or only by the hour.
- [2025-06](https://www.reddit.com/r/UCalgary/comments/1l2t3kz/) A student could not find out how to get a permit for a lot near their classes; commenters described long waitlists for permits.
- [2024-03](https://www.reddit.com/r/UCalgary/comments/1bde5cr/) A driver received a $0 ticket despite paying for the day and could not tell whether the parking space was restricted.
- [no date](https://www.reddit.com/r/UCalgary/comments/1nxv7ad/) A student who could not get a permit could not afford the daily parking cost near campus.
- [no date](https://www.reddit.com/r/UCalgary/comments/1t1ddb4/) A visitor without a parking pass or transit pass could not find free parking for a short evening visit.

### Gym too crowded (6)

- [2026-12](https://www.reddit.com/r/UCalgary/comments/1y9ssje/) Students reported avoiding or limiting use of the campus gym because it was packed, busy at their available times, or required long waits for machines.
- [2026-03](https://www.reddit.com/r/UCalgary/comments/1rvs2y1/) A gym user said the facility was crowded at all times and waiting in equipment queues made workouts tiring.
- [2024-12](https://www.reddit.com/r/UCalgary/comments/1h7gmwp/) A student found the campus gym so crowded that they were unsure when they could use it and questioned paying a mandatory fee for a facility they could not comfortably access.
- [2024-10](https://www.reddit.com/r/UCalgary/comments/1fufwej/) A student was uncomfortable going to the gym when it was crowded and asked when it would be less busy.
- [2023-12](https://www.reddit.com/r/UCalgary/comments/18q75ce/) A student wanting to start using the fitness centre could not tell when it would be least crowded, while commenters said it was often busy even early or late.
- [no date](https://www.reddit.com/r/UCalgary/comments/1vcts4l/) A prospective student wanted to know when the campus gym was less crowded; a commenter reported difficulty finding a cable machine when it was busy.

### Transit and long commutes (6)

- [2025-10](https://www.reddit.com/r/UCalgary/comments/1ocfpaa/) A student commuting from Airdrie could not find a morning ride and said public transit took nearly three times as long as driving.
- [2025-03](https://www.reddit.com/r/UCalgary/comments/1jardq8/) A student described long, unreliable and sometimes unsafe transit commutes that made getting to campus exhausting and caused them to miss events or leave early.
- [2024-09](https://www.reddit.com/r/UCalgary/comments/1fpgvh3/) A commuter reported that late, early or missing buses and long connections made trips to campus unreliable and time-consuming.
- [2024-08](https://www.reddit.com/r/UCalgary/comments/1ezsehy/) A student staying late was worried about taking the C-Train home alone around 10 p.m.
- [2024-08](https://www.reddit.com/r/UCalgary/comments/1elamhs/) A prospective student could not tell whether a reported 90-minute transit trip from northwest Calgary to campus was realistic.
- [2024-07](https://www.reddit.com/r/UCalgary/comments/1e578d3/) A prospective student looking for housing outside Calgary was unsure whether the commute to campus would be reliable.

### Exam dates and times (6)

- [2026-10](https://www.reddit.com/r/UCalgary/comments/1x1vgbu/) A student with accommodations did not know when their exam schedule would be emailed and needed the date to plan Christmas travel.
- [2026-09](https://www.reddit.com/r/UCalgary/comments/1wq241j/) A student could not predict when their finals would fall and was unsure whether to book a flight before the schedule came out.
- [2025-02](https://www.reddit.com/r/UCalgary/comments/1ii36cn/) A student needed to know when the winter final schedule would be released to plan around important commitments.
- [2023-02](https://www.reddit.com/r/UCalgary/comments/111e7cs/) A student was waiting for the final exam schedule and complained it was taking a long time to be released.
- [2021-04](https://www.reddit.com/r/UCalgary/comments/n0mt4c/) A student misread the final exam time and missed the exam.
- [2020-02](https://www.reddit.com/r/UCalgary/comments/f1tbm8/) A student did not know when the final exam schedule would be released and could not confidently plan a holiday.

### Drop and withdrawal deadlines (6)

- [2026-01](https://www.reddit.com/r/UCalgary/comments/1qlan2e/) The student confused the course drop deadline with the swap deadline, then faced a W and a $724 balance after dropping a day late.
- [2025-10](https://www.reddit.com/r/UCalgary/comments/1nxd8p7/) The student was confused about the withdrawal date and whether withdrawing would incur a fee or affect their GPA and transcript.
- [2025-04](https://www.reddit.com/r/UCalgary/comments/1k25qr0/) After missing the drop date, the student could not tell what fees would apply or whether deferral or an exception was possible.
- [2025-04](https://www.reddit.com/r/UCalgary/comments/1jydbwb/) A system error prevented the student from withdrawing before the deadline, and they could not reach Enrolment Services before a next-morning exam.
- [2023-12](https://www.reddit.com/r/UCalgary/comments/18bwcb4/) The student had to decide whether to withdraw before the next day's deadline but had not received a final assignment mark or a reply from the instructor.
- [2022-09](https://www.reddit.com/r/UCalgary/comments/xjgagz/) The student was unsure whether the post-deadline rule meant they could no longer drop the course or would simply lose the refund.

### Reaching an advisor (6)

- [2026-03](https://www.reddit.com/r/UCalgary/comments/1rzfka6/) An incoming student could not figure out which office to contact or how to book an academic advising appointment.
- [2025-03](https://www.reddit.com/r/UCalgary/comments/1jl7ppu/) The incoming student had emailed an advisor about transfer credits and course requirements but had not received an answer.
- [2025-03](https://www.reddit.com/r/UCalgary/comments/1jkww9p/) The student could not get an in-person advising appointment during course selection and expected long waits or unanswered calls and emails.
- [2024-08](https://www.reddit.com/r/UCalgary/comments/1ejco31/) The student could not get an advising appointment before needing to submit their course schedule and did not know where to find drop-in advising.
- [2024-04](https://www.reddit.com/r/UCalgary/comments/1bwlvbu/) The student struggled to get an advising appointment during course scheduling and received little guidance after waiting.
- [2024-03](https://www.reddit.com/r/UCalgary/comments/1bq7iri/) The student could not get a clear answer from advising about a graduation issue and was told to wait for an email response.

### Too hot or too cold (6)

- [2026-12](https://www.reddit.com/r/UCalgary/comments/1ymdclu/) A student writing a final in the Red Gym reported being very cold during the exam.
- [2026-10](https://www.reddit.com/r/UCalgary/comments/1xixadu/) The poster said the library was too hot in summer and freezing in winter, making its temperature uncomfortable across seasons.
- [2026-06](https://www.reddit.com/r/UCalgary/comments/1u0b999/) The poster found campus buildings too warm and wanted to know where they could find a cooler place.
- [2025-09](https://www.reddit.com/r/UCalgary/comments/1nqgpws/) The poster said campus buildings were so cold they needed several layers and could not comfortably study.
- [2022-11](https://www.reddit.com/r/UCalgary/comments/ykdu80/) The poster could not find a warm building on campus while feeling cold.
- [2022-10](https://www.reddit.com/r/UCalgary/comments/xx9p8a/) The poster found TFDL's fourth floor too cold to study comfortably despite its quiet and comfortable seating.

### Washroom and fountain quality (6)

- [2026-09](https://www.reddit.com/r/UCalgary/comments/1wm43hd/) A poster says campus fountain water is usually warm and tastes bad; commenters also report steaming or unpleasant water and buying bottled water instead.
- [2026-02](https://www.reddit.com/r/UCalgary/comments/1qtiqpa/) A commenter reports a frequently trashed bathroom, a long line and floor litter in another, and cold water in an ICT washroom.
- [2025-02](https://www.reddit.com/r/UCalgary/comments/1iiriu5/) A poster asks about campus dirtiness, and commenters describe filthy bathrooms, overflowing garbage, and infrequent cleaning.
- [2025-01](https://www.reddit.com/r/UCalgary/comments/1idu69k/) Commenters describe unpleasant washrooms, including humid or dirty facilities in named campus buildings.
- [2024-09](https://www.reddit.com/r/UCalgary/comments/1frp4vf/) A poster says stalls are often left with urine on the seats and toilet paper on the floor.
- [2021-09](https://www.reddit.com/r/UCalgary/comments/pxb1s7/) A poster raises poor-tasting fountain water, and commenters say some fountains taste bad or do not work.

### Food late, food price (5)

- [2025-08](https://www.reddit.com/r/UCalgary/comments/1mybrlb/) A student says campus food is expensive and that free LRT park-and-ride spaces fill early, leaving parking a concern for commuters.
- [2022-11](https://www.reddit.com/r/UCalgary/comments/ym1rog/) A commuter buying lunch at Mac Hall daily was unsure whether the expense was reasonable and said they were concerned about their bank account.
- [no date](https://www.reddit.com/r/UCalgary/comments/xo28t4/) A person on campus on Sunday evening could not find coffee available after 5 pm.
- [no date](https://www.reddit.com/r/UCalgary/comments/1nkurkj/) A student finishing class late and then studying sometimes found the dining centre had no food available at 10:30 pm.
- [no date](https://www.reddit.com/r/UCalgary/comments/1evnkv7/) An off-campus student was looking for reasonably priced vegetarian food and was unsure whether the dining halls were an option.

### Lost and found (4)

- [2025-09](https://www.reddit.com/r/UCalgary/comments/1nqfhjy/) A student who lost an important item across several buildings was unsure whether to check TFDL, Mac Hall, or Murray lost and found.
- [2024-12](https://www.reddit.com/r/UCalgary/comments/1h64fys/) A student lost their AirPods somewhere between a lecture in ICT and the second floor of Hunter Student Commons near the enrolment office.
- [2024-11](https://www.reddit.com/r/UCalgary/comments/1gwq5h4/) A student lost a sentimental ring on campus and did not know whether there was a nearby lost and found.
- [2023-02](https://www.reddit.com/r/UCalgary/comments/10y7z2u/) A student who lost a valued water bottle had already checked two lost and found locations and did not know how lost items were collected.

### Nap and prayer rooms (4)

- [2025-03](https://www.reddit.com/r/UCalgary/comments/1j9sw3j/) Students said people sometimes occupied Engineering nap pods without booking, leaving booked users unable to use them.
- [2024-11](https://www.reddit.com/r/UCalgary/comments/1goy2ki/) A commenter said Engineering nap pods were often occupied and the former shared nap room had closed after being misused.
- [2024-09](https://www.reddit.com/r/UCalgary/comments/1fkdhcf/) A student did not know whether campus had a prayer space dedicated to Muslim women.
- [2024-01](https://www.reddit.com/r/UCalgary/comments/19avtin/) A student sought a place to nap on campus and commenters described limited comfort, noise, and uncertainty about nap-pod availability.

### Where a class meets, sitting in (3)

- [2025-04](https://www.reddit.com/r/UCalgary/comments/1jx0wi7/) A person could not find the current time and location of classes because Schedule Builder showed locations only for upcoming or early-current terms.
- [2025-01](https://www.reddit.com/r/UCalgary/comments/1id69cz/) A visitor who wanted to audit a class could not find its date, time, or location in the calendar.
- [2023-09](https://www.reddit.com/r/UCalgary/comments/16cpdi5/) A student could not see lecture, lab, or tutorial rooms on course pages and said this made it harder to know room occupancy and join other sections.

### Microwaves (3)

- [no date](https://www.reddit.com/r/UCalgary/comments/1imgfx6/) A student with classes in Mathison could not find a nearby microwave after ones in other buildings appeared to be gone.
- [no date](https://www.reddit.com/r/UCalgary/comments/16gu3z2/) A student in the Education block or tower could not locate a microwave to warm lunch.
- [no date](https://www.reddit.com/r/UCalgary/comments/1inacin/) A student seeking a quieter lunch spot wanted to find a microwave nearer to the science theatres.

### Other: residence, health plan, safety, classes moving online and the rest (27)

- [2026-11](https://www.reddit.com/r/UCalgary/comments/1xlfpw2/) A student said exam desks were too small to comfortably fit the test and permitted materials.
- [2026-09](https://www.reddit.com/r/UCalgary/comments/1wmoiv5/) A Rundle Hall resident could not change their room temperature with the thermostat, and a maintenance request had not fixed it.
- [2026-06](https://www.reddit.com/r/UCalgary/comments/1u1p8om/) Students described limited dental and counselling coverage, out-of-pocket costs, and concern that automatic plan enrollment could block access to public dental assistance.
- [2026-04](https://www.reddit.com/r/UCalgary/comments/1saq73a/) A student reported seeing mice in campus food areas and residence despite keeping their own living space clean.
- [2026-01](https://www.reddit.com/r/UCalgary/comments/1qipx1w/) A student could not tell which dental cleaning and examination costs the plan would cover and faced unclear estimates.
- [2026-01](https://www.reddit.com/r/UCalgary/comments/1qcdl1a/) A first-year student felt too intimidated and unsure about lifting to start using the university gym.
- [2025-11](https://www.reddit.com/r/UCalgary/comments/1ope0nk/) Students can have difficulty discovering the university's scattered student tools and resources.
- [2025-07](https://www.reddit.com/r/UCalgary/comments/1m8qiu2/) Students reported difficulty booking counselling appointments during the school year, especially in fall and winter.
- [2025-07](https://www.reddit.com/r/UCalgary/comments/1lr72uj/) A student worried the dining-centre food would become repetitive over a year; commenters described repetitive, bland food and poor weekend meals.
- [2025-03](https://www.reddit.com/r/UCalgary/comments/1j8f4mi/) A resident described poor meal-plan food, cramped and aging rooms, mice, and loud or intrusive behavior in International House.
- [2025-03](https://www.reddit.com/r/UCalgary/comments/1j7m893/) A resident found the unlimited plan restrictive because they could eat only at The Landing and could not take food out or bring bags.
- [2024-05](https://www.reddit.com/r/UCalgary/comments/1coh0lv/) A resident said thin walls let them hear conversations and other activity from neighboring rooms, disrupting sleep.
- [2024-04](https://www.reddit.com/r/UCalgary/comments/1c3n200/) The poster wanted to know whether campus felt safe when staying late.
- [2024-01](https://www.reddit.com/r/UCalgary/comments/1aenwea/) Students said the Landing meal-plan food was often poor and offered few decent or healthy choices.
- [2023-12](https://www.reddit.com/r/UCalgary/comments/1883r8z/) A student asked whether the dining-centre food was worth the cost and reported hearing that students had gotten food poisoning.
- [2023-03](https://www.reddit.com/r/UCalgary/comments/12664r0/) Looking up professor ratings, course details, and room locations from Schedule Builder takes extra clicks.
- [2022-10](https://www.reddit.com/r/UCalgary/comments/ydnvvq/) People on campus were uncertain about a reported armed-person incident and whether the all-clear message was reliable or timely.
- [2022-08](https://www.reddit.com/r/UCalgary/comments/wt8rtm/) The poster returned from a brief coffee run to find a stranger had taken their backpack and laptop from a Mac Hall table.
- [2022-02](https://www.reddit.com/r/UCalgary/comments/suspfe/) A student with exam accommodations said a professor planned to have accommodated students write in the regular classroom instead of the exam centre, at a late start time.
- [2021-12](https://www.reddit.com/r/UCalgary/comments/rj3vdf/) A student said an online course’s time changed after it moved online, forcing them to drop a long-wanted in-person class that conflicted with it.
- [2021-11](https://www.reddit.com/r/UCalgary/comments/qq8jh3/) Students had to search separately for professor reviews while using Schedule Builder.
- [2021-11](https://www.reddit.com/r/UCalgary/comments/qt8mo2/) The poster, an alum writing a novel, could not determine whether a bell still signaled the end of classes.
- [2021-10](https://www.reddit.com/r/UCalgary/comments/qhq3yv/) A student saw all four winter courses move online and faced uncertainty about how class delivery would continue to change.
- [2021-09](https://www.reddit.com/r/UCalgary/comments/pg2ijh/) A commenter could not find the Discord Student Hub because the provided link opened Discord without adding them and the FAQ did not explain where to find hubs.
- [2021-08](https://www.reddit.com/r/UCalgary/comments/patl88/) A first-year student discovered that three of four classes had changed from in-person to online shortly before term and did not know whether more changes were coming.
- [2019-12](https://www.reddit.com/r/UCalgary/comments/edxq2h/) A commenter said some instructors were knowledgeable but ineffective at teaching.
- [2019-06](https://www.reddit.com/r/UCalgary/comments/byrz0m/) A residence student found mouse urine stains and droppings under their sink and did not know whether rodents were a problem in the residence.
