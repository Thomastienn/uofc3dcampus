# How busy buildings and halls are

Made 2026-12-26. `scripts/build_busy.py` writes the guess (`data/busy.json`); `viewer/src/courses/pulse/` shows it.

**Answer.** Nobody publishes how many people are in a university building or hall, but for the Taylor Family Digital Library
(TFDL). From the class timetable the app guesses a level (quiet, steady, busy) for 26 buildings and 620 stretches of hall, in every
half hour of a class week. With the real rooms of Fall 2022 and Winter 2023 in place of guessed ones:

| | Same level | The same with no class sizes | Always the place's commonest level | Two levels off |
|---|---|---|---|---|
| Halls | 84.1% | 82.1% | 50.5% | 0.2% |
| Buildings | 74.0% | 70.9% | 50.1% | 1.7% |

The second column is the safer figure. The old lists have no class sizes, so the test makes them up from the real rooms, by the rule the
guess itself reads them with, and that flatters the first column. The app says "7 in 10" and "8 in 10", which holds for both.

This tests where the classes met. It does not test that people come, or walk, as assumed: there is no count of people to test it on.

## Why an earlier test advised against it

The test of 2026-12-19 (`class-schedule.md`, "Guessing the building") got 54% to 55% of the levels of buildings right, about as many
as always saying the same one. Run again it gave the same. What is different now:

- **Halls, not only buildings.** Many buildings feed one hall, so the wrong guesses of single classes cancel out.
- **People walking through count,** not only those in class. That is what a visitor meets.
- **A class's size** says something of the room it needs. On the terms used for choosing, with made-up sizes, the levels of
  buildings went from 67% to 70% right.
- **Odds.** Each level of a building says how often such a guess was right, so a weak one shows as weak.

## How it is made

1. *Classes:* every main campus section of the term on now or next that has a time, with its students enrolled (`data/enrolment/`).
2. *Where:* each class is spread over the buildings it may meet in, by its course's past (`build_class_buildings.py`), weighed with
   how well its capacity fits the rooms of each (`busy_place.py`). One capacity in five is the seat count of the class's own room;
   the rest are numbers a department picked, often round. Only the sum over all classes of a place is kept.
3. *Walking:* when classes change, students walk the app's own map to where they go next (`busy_walk.py`), by the shortest way or
   the one indoors: half stay in where that takes 2 minutes longer.
4. *Level:* against the place's own busiest time (all but its top 2% of half hours, 8:00 to 18:00): quiet under a third, busy from
   two thirds. No number of people is written, as nothing could check one.
5. *Odds:* the classes are put in buildings at random by their chances, 40 times. How often the level stays the same was compared
   with how often it was right on the four terms the method was chosen on.

Not guessed, and gray on the map: a building with under 100 students in class at its busiest. A hall under 60 people is not drawn.
A weekend, the night (22:00 to 8:00) and a day with no classes are quiet all through. Final exams are gray: the timetable has none of them, and they fill rooms.

**Assumed, as nothing on this campus says it:**

| Number | Value | From |
|---|---|---|
| How long the rush at a change lasts | 20 minutes, from 15 before a class starts | [University of Georgia](https://fyi.coe.uga.edu/2021-08-fall-semester-peak-class-changes/), a staff statement |
| Walkers between two changes | a third of those at a change | [University of New Brunswick](https://www.unb.ca/research/transportation-group/_assets/documents/unb-ctrl-report-quantifying-travel-demand.pdf), fig. 8: 2 to 4 times fewer |
| Of those who stay between classes, the share in MacEwan Student Centre, not the library | two thirds | its [120,000 people a week](https://macewancentre.com/planning/tables/), against [12,000 a day hoped for at TFDL](https://www.constructioncanada.net/hitting-the-books-at-the-taylor-family-digital-library/) |
| Straight on to another class; by train, by car; who leaves or comes at which hour | 35%; 45%, 40%; see `LEAVE` and `COME` | our guess |

With another value for one of these, 78% to 98% of the levels of halls stay the same and 88% to 99% of those of buildings; with all eight
changed at once, 66% to 81% and 87% to 92%. Halls hang most on when the rush falls: 86% stay the same with all of it before the class
starts, 78% with half of it after. The timetable speaks for before: 96% of students leave a class 10 or 15 minutes before the next
half hour, and 99% start on one. Also tried: a quarter or half as many between changes, straight on 15% or 60%, MacEwan 40% or 95%, by train 25% and
by car 55%, 40% fewer who leave, and nobody or everybody on the longer way indoors.

## The test

Fall 2022 was guessed from the lists up to fall 2018, winter 2023 from those up to winter 2019, as the newest full lists are four
years older than the term shown. The method was chosen, and the odds set, on fall 2019, winter 2020, fall 2021 and winter 2022, guessed from
the lists up to fall 2017 or winter 2018. The bar was written before each scoring.

- **First scoring:** at a class change, halls 81% and 82% right (always the commonest: 48%, 49%), buildings 75% and 73% (47%, 49%).
  It passed.
- **Scored again after three changes made for their meaning:** walkers spread over the half hour, halls by the half hour as buildings
  are, and the lists of four more faculties. The table at the top is the last. Do not choose between methods by these two terms again.
- **The sizes of past classes are made up,** as the old lists have none: drawn from the class's real room the way Winter 2027's
  capacities fit theirs. Hence the column without them.
- **Each of the six terms alone:** halls 79% to 85%, buildings 66% to 76%; with no sizes 76% to 82% and 64% to 72%.

The odds the app writes for a building, set on the four terms, and how often such levels were right in the two kept apart:

| Written | 50% | 60% | 70% | 80% | 90% |
|---|---|---|---|---|---|
| Right | 48% | 60% | 72% | 86% | 96% |
| Of | 808 | 450 | 1036 | 654 | 1437 |

All of these count 8:00 to 18:00 only. Later nearly every building is quiet, which would flatter them: there 97% of the levels of
buildings were right, 96% by always saying the commonest, and 1697 of the 1720 written as 90%.

The checks that `build_busy.py` does not print are in `local/busy/` (`doubts.py`, `doubts2.py`, `doubts3.py`), outside the repository.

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
- **What is not a class:** exams, events, clubs, staff and visitors. Labs, libraries and food courts keep other hours than lectures.
  TFDL shows its own live count instead, when the time shown is now.
- **Outdoors.** The walks go there, but no line is drawn.
- **Walks between two rooms of one building.** With them, 0.3% of the levels of halls would be others.

## What would settle it

People counted in a few halls at a few class changes, in steps of 5 minutes to see when the rush falls, once classes start on 2027-01-11. For the pull between classes: TFDL's own
readings, kept since 2026-12-19.
