# Courses

Courses are found by code and read on a card: requirements, how it is graded, the courses that name this one, sections and past terms.

## Sub-features

- `course-leads` lists the courses whose prerequisites name this one and opens them.
- `course-past` says which past terms had the course.
- `course-outlines` says what the outline of the term shown, else the newest, has on grading, tests, letters and textbooks, how that changed and compares, then links every outline.
- `course-free` lists next term's courses with no prerequisites and open seats.
- `course-no-final` lists next term's Science courses with no final exam.

## How to get to it (user POV)

- Type a course code in the search field, pick the course.
- Tap `Courses` under the empty field, or type `courses` and tap its row, then the button `No prerequisites` or `No final exam`.

## Driving it with ui.sh

Preconditions: baseline. Counts change with each data fetch: read them with `$U tree`.

- **Leads.** `$U open ''`, `$U fill "$SB" 'cpsc 331'`, `$U click button 'CPSC 331 Data Structures, Algorithms, and Their Analysis'`, `$U see 'Leads to 21 courses'` (the count: `$U tree`): a closed section under the schedule, with fewer than 10 its hint is one of them and how many more. A click on it lists them all.
- **Open one.** `$U click button 'CPSC 411 Compiler Construction'`. Open its card's `Prerequisites` section (`2 needed`): it holds a `CPSC 331` button.
- **Past.** On the same card open `More about this course`, then `Past and usual times` (`Past terms` where no usual time is known): its line says the last one, `Ran before in` inside lists all of them.
- **Outlines.** `$U open '?course=BIOL%20305&date=2026-12-29'`, `$U see 'Final 40%'`: the closed section `Course outlines`, its line with the tests, and the term only where it is not the one shown. Click it: `What the grade is made of`, `Over the terms`, `Beside other BIOL courses`, then the links and `Other terms`. `ART 311` has no such section.
- **Outlines, other cases.** `MATH 267` in Winter 2027: `LEC 1` and `LEC 2` to pick from. `BIOL 211`: the newest is of a past term and says so. `MATH 249`: `We could not read what this grade is made of`, and its link. Which course shows which case changes as outlines are posted: `data/grading/<SUBJECT>.json` has them.
- **Teacher.** `$U open '?course=CPSC%20449&date=2026-11-16'`, `$U click radio 'Winter 2027'`, `$U click link 'Janet Leahy'`, `$U see 'Rate My Prof'`: her staff card; that button is a search on Rate My Professors. `$U click button 'Close'`: the course again, still on Winter 2027. A name with "(opens in new tab)" is one we could not match, and opens the search on that site.
- **Office.** `$U open '?course=CPSC%20449'`, `$U click radio 'Winter 2027'`, `$U click link 'Janet Leahy'`, `$U click button 'Show on map'`: the map flies to the pinned room, `ICT 655`, and its card opens, with `Directions` on it. No start is asked for. `$U click button Back` (or `$U ab back`) returns to her card, and `$U click button 'Close'` to the course, still in Winter 2027.
- **PASS.** `$U open '?course=ACCT%20217&date=2026-11-16'`, open the `PASS study sessions` section, click a session row (`$U tree` for its name): its room shows on the map with `Directions` on its card, and `Back` returns to the course. Once that term is over (`date=2027-01-13`) the section is under `More about this course`.
- **Free.** `$U open ''`, `$U click searchbox "$SB"`, `$U click button Courses`, `$U click button 'No prerequisites'`, `$U see 'The calendar lists no prerequisites'`. A subject row then lists its courses.
- **No final.** `$U open ''`, `$U fill "$SB" 'cpsc no final exam'`, `$U see 'Only Science courses with a posted outline are covered'`: the courses under it. `no final` alone lists the subjects.

## Gotchas

- On a phone a card pulled up goes back down once search is used: raise it again for what is lower on it.
