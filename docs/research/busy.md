# How busy buildings and halls are

Made 2026-12-26, and again 2026-12-30, when people between classes were added. `scripts/build_busy.py` writes the guess
(`data/busy/<term>.json`, for the term on now and each one ahead that has half its seats taken); `viewer/src/courses/pulse/` shows it.
The numbers here are of Winter 2027.

**Answer.** Nobody publishes how many people are in a university building or hall, but for the Taylor Family Digital Library
(TFDL). From the class timetable, and from where people between classes eat and sit, the app guesses a level (quiet, steady, busy) for
29 buildings and 622 stretches of hall, in every half hour of a class week. Three things were tested:

| Test | Result | Before 2026-12-30 |
|---|---|---|
| TFDL's own live count at 8 moments of class weeks, 2024 to 2025, in percent full | off by 9 points, r = 0.89 | off by 30 points, r = 0.72 (and not shown) |
| Wi-Fi users on campus by the hour, 2006: people on campus against them | off by 4% of the peak | 11%, with those in class alone |
| The level with the real rooms of Fall 2022 and Winter 2023 in place of guessed ones: halls | 84% the same (always the commonest: 53%) | 84% (51%) |
| The same: buildings | 63% the same (51%) | 74% (50%) |

**Why buildings went from 74% to 63%.** Until 2026-12-30 all who walked through a building in a half hour counted as if they had been in it for
all of it. That crowd is the same in the guess and in the truth it is held against, so it hid wrong guesses of where classes meet. Now
a walker counts for the minutes they are inside. On the four terms the method is chosen on, the old way of counting gets 72% and this one 61%,
but the old one is off by 14 points at TFDL and this one by 9. So TFDL's count helped to choose this way of counting; no number was set by it. The odds on a building's card went down with it.

The last two rows test where the classes met. They do not test that people come, stay or walk as assumed. The old lists have no class
sizes, so the test makes them up from the real rooms, by the rule the guess itself reads them with, and that flatters it: without
sizes the older version got 2 points less for halls and 3 less for buildings.

## Why an earlier test advised against it

The test of 2026-12-19 (`class-schedule.md`, "Guessing the building") got 54% to 55% of the levels of buildings right, about as many
as always saying the same one. Run again it gave the same. What is different now:

- **Halls, not only buildings.** Many buildings feed one hall, so the wrong guesses of single classes cancel out.
- **People walking through count,** not only those in class. That is what a visitor meets.
- **A class's size** says something of the room it needs. On the terms used for choosing, with made-up sizes, the levels of
  buildings went from 67% to 70% right.
- **Odds.** Each level of a building says how often such a guess was right, so a weak one shows as weak.

## How it is made

1. *Classes:* every main campus section of the term that has a time, with its students enrolled (`data/enrolment/`).
2. *Where:* each class is spread over the buildings it may meet in, by its course's past (`build_class_buildings.py`), weighed with
   how well its capacity fits the rooms of each (`busy_place.py`). One capacity in five is the seat count of the class's own room;
   the rest are numbers a department picked, often round. Only the sum over all classes of a place is kept.
3. *Between classes* (`busy_stay.py`): 6,000 made-up students each take four or five courses of the term that do not clash. Their gaps say how
   many are on campus and not in class. Of those, some are where food is sold, more at noon, by how many places sell it in each building, and
   the rest where the university's map lists seats to study.
4. *Walking:* when classes change, students walk the app's own map to where they go next (`busy_walk.py`), by the shortest way or
   the one indoors: half stay in where that takes 2 minutes longer.
5. *Level:* against the place's own busiest time (all but its top 2% of half hours, 8:00 to 18:00): quiet under a third, busy from
   two thirds. No number of people is written, as nothing could check one.
6. *Odds:* the classes are put in buildings at random by their chances, 40 times. How often the level stays the same was compared
   with how often it was right on the four terms the method was chosen on. MacEwan Hall and Student Centre and TFDL have few classes, so they show no odds.

Not guessed, and gray on the map: a building with under 100 people at its busiest, those who walk through left out. A hall under 60 people is not drawn.
A weekend, the night (22:00 to 8:00) and a day with no classes are quiet all through. Final exams are gray: the timetable has none of them, and they fill rooms.

**Assumed, as nothing on this campus says it:**

| Number | Value | From |
|---|---|---|
| How long the rush at a change lasts | 20 minutes, from 15 before a class starts | [University of Georgia](https://fyi.coe.uga.edu/2021-08-fall-semester-peak-class-changes/), a staff statement |
| Walkers between two changes | a third of those at a change | [University of New Brunswick](https://www.unb.ca/research/transportation-group/_assets/documents/unb-ctrl-report-quantifying-travel-demand.pdf), fig. 8: 2 to 4 times fewer |
| Share of a gap spent on campus; who is there half an hour before the first class, and who of them half an hour before that; who stays on after the last, and who of them half an hour on | half; 30%, 80%; 30%, 90% | set so that people on campus fit the Wi-Fi users of 2006. TFDL's count, not used for it, agrees: a quarter or three quarters of a gap fits it worse. With more who come early the Wi-Fi fits better (2% to 3% off), but the library would be busy at 8:00, and at 7:47 on a Tuesday of 2026 it was 5% full |
| Of those not in class, the share where food is sold | 21% at 10:00, 36% at 12:30, 23% at 14:00 | people counted by Wi-Fi in a dining building and four others at [IIIT Delhi](https://doi.org/10.6084/m9.figshare.6007652) (I-BLEND, CC0), an hour earlier as lunch is; after 16:00 our guess |
| Which building they eat in | by its number of food places, two thirds in MacEwan Hall and Student Centre | the places on the map |
| Seats to sit in between classes | TFDL 995, others by the map's list | the capacities its [live count](https://waitz.io/ucalgary) gives for floors 2 to 6, added up; the university's map lists 156 there |
| By train, by car | 45%, 40% | our guess |

With another value for one of these, 75% to 100% of the levels of halls stay the same, 92% to 100% of those of buildings, and 69% to 100% of those of
MacEwan Hall, the Student Centre and TFDL; with five changed at once, 72%, 87% and 65%. Halls hang most on when the rush falls. The timetable
speaks for before the class starts: 96% of students leave a class 10 or 15 minutes before the next half hour, and 99% start on one.

**Do people eat when we say?** Tested on the second half of the Delhi counts (2016 on) with the curve of the first. The dining building's level is
right 26% of the time by the lecture building's people (r = -0.04), 41% by all who are not in class (r = 0.47), and 54% with the lunch curve
(r = 0.67). Always saying its commonest level gets 56%. So the curve gets the hours in the right order, not every level.

## The test

Fall 2022 was guessed from the lists up to fall 2018, winter 2023 from those up to winter 2019, as the newest full lists are four
years older than the term shown. The method was chosen, and the odds set, on fall 2019, winter 2020, fall 2021 and winter 2022, guessed from
the lists up to fall 2017 or winter 2018. The bar was written before each scoring.

The scores below are of the version of 2026-12-26.

- **First scoring:** at a class change, halls 81% and 82% right (always the commonest: 48%, 49%), buildings 75% and 73% (47%, 49%).
  It passed.
- **Scored again after three changes made for their meaning:** walkers spread over the half hour, halls by the half hour as buildings
  are, and the lists of four more faculties. Do not choose between methods by these two terms again.
- **The sizes of past classes are made up,** as the old lists have none: drawn from the class's real room the way Winter 2027's
  capacities fit theirs. Hence the column without them.
- **Each of the six terms alone:** halls 79% to 85%, buildings 66% to 76%; with no sizes 76% to 82% and 64% to 72%.

The odds the app writes for a building, set on the four terms, and how often such levels were right in the two kept apart:

| Written (2026-12-30) | 40% | 50% | 60% | 70% | 80% | 90% |
|---|---|---|---|---|---|---|
| Right | 48% | 45% | 56% | 71% | 82% | 94% |
| Of | 573 | 592 | 501 | 1019 | 437 | 816 |

All of these count 8:00 to 18:00 only. Later nearly every building is quiet, which would flatter them: there 97% of the levels of
buildings were right, 96% by always saying the commonest, and 1697 of the 1720 written as 90%.

The checks that `build_busy.py` does not print are in `local/busy/` (`doubts.py`, `doubts2.py`, `doubts3.py`, and `stay/` for people between classes), outside the repository.

## Against counts of people

- **By the hour:** Wi-Fi users on this campus in March and April 2006 ([Mahanti, Williamson and Arlitt 2007](https://cspages.ucalgary.ca/~cwill/papers/2007/aniket-perf2007.pdf),
  fig. 3, read off the chart) follow the students in class hour by hour: r = 0.98 over 14 hours.
- **By the day** (fig. 2): Tuesday 1190, Friday 720, Saturday 305, Sunday 320. Friday is 61% of Tuesday there, 72% in the timetable. An
  engineering building at the [University of Manitoba](https://files.sciengine.com/pdfs/2492-6035/C9A8503769174A99A1E75EE2CE14C6BC.pdf)
  has 253 connections an hour on a weekend, 886 on a weekday and about 2,200 at its peak. So a weekend is quiet.
- **Which halls:** the student paper names two crowded ones, MacEwan Hall to Science B
  ([2021](https://thegauntlet.ca/2021/03/11/ucalgary-nostalgia-reminiscing-on-pre-pandemic-activities-on-campus/)) and Science A to Science B
  (2019). They come out first and fourth of the links between buildings. How many stay indoors was set knowing the first.
- **Every hall:** no count was found, on any date.

## Popular ways between classes

The 12 spots most walks between classes pass (`scripts/analysis_walks.py`), as a share of all walks, went by seats times seats, so they
disagreed with the halls. They now go by the same timetable. On the map as "Busy spots" until 2026-12-30: a share such as "~22%" told
people little there, so now only search has them.
With the real rooms as truth, at the 100 points most walks cross, its error in the share of walks fell from 3.3 points to 1.9 (Fall 2022)
and from 3.1 to 1.7 (Winter 2023), and all 12 true spots are named, where 11 were.

## Tried and left out

- **Google's popular times.** Signed out, Google Maps is "a limited view" without them, even for a shopping mall (2026-12-30). Its API for developers does not have them. Nothing here may need a login, so they are not used.
- **Fewer people at 8:00,** as counted in Singapore: the Wi-Fi users of this campus at that hour are more than we guess, not fewer.
- **Arrival and departure by a curve of the hour,** our guess until 2026-12-30: by it 1,500 more students had left MacEwan Hall and the library on
  a Tuesday morning than had come. The made-up students took its place.

- **One class to a room at a time,** built three ways: no gain. It moves classes between rooms of one size, which are in several buildings.
- **A capacity as the seat count of one room.** With made-up sizes the likeliest building was right for 53% of students instead of 31%.
  On 37 lectures of Fall 2024 to Winter 2026 whose room a public page gives it gained nothing (30% against 32%): the made-up sizes
  had been too neat. Point 2 above is what was left.
- **Today's rooms in place of a course's past,** and **each building's past share of all class hours as a limit:** both worse.
- **The class lists of 2015 to 2024 for "usual times":** right 66.5% against 66.1%, under the 1 point asked for. The 165 courses it would
  add would be right 13% of the time.

## What it leaves out

- **Who stays away.** All who are enrolled are taken to come. At the [National University of Singapore](https://www.biorxiv.org/content/10.1101/2021.05.14.444124v1.full.pdf)
  41% came to lectures at 8:00 and 56% to 58% from 10:00, so mornings may be quieter than shown.
- **What is not a class:** exams, events, clubs, staff and visitors. Labs keep other hours than lectures. The gym says it is busiest from 12:00 to
  13:00 and 15:00 to 19:00, but nothing says how many come. Dinner in the residences' Dining Centre is not guessed either.
  TFDL shows its own live count instead, when the time shown is now.
- **Outdoors.** The walks go there, but no line is drawn.
- **Walks between two rooms of one building.** With them, 0.3% of the levels of halls would be others.

## What would settle it

People counted in a few halls at a few class changes, in steps of 5 minutes to see when the rush falls, once classes start on 2027-01-11. For the pull between classes: TFDL's own
readings, kept since 2026-12-19, and a count in MacEwan Hall at noon, which nothing here has tested.
