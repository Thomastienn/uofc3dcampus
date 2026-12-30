# Courses

Courses are found by code and read on a card: requirements, how it is graded, the courses that name this one, sections and past terms.

## Sub-features

- `course-leads` lists the courses whose prerequisites name this one and opens them.
- `course-past` says which past terms had the course.
- `course-outlines` says what the outline of the term shown, else the newest, has on grading, tests, letters and textbooks, how that changed and compares, then links every outline.
- `course-free` lists next term's courses with no prerequisites and open seats.
- `course-discord` lists the Discord servers students added to a course for the term shown, and takes a new one.
- `course-no-final` lists next term's Science courses with no final exam.

## How to get to it (user POV)

- Type a course code in the search field, pick the course.
- Tap `Courses` under the empty field, or type `courses` and tap its row, then `No prerequisites, seats open` or `No final exam`.

## Driving it with ui.sh

Preconditions: baseline. Counts change with each data fetch: read them with `$U tree`.

- **Leads.** `$U open ''`, `$U fill "$SB" 'cpsc 331'`, `$U click button 'CPSC 331 Data Structures, Algorithms, and Their Analysis'`, `$U see 'Named in 21 courses'` (the count: `$U tree`): a closed section under the schedule, its hint one of them and how many more. A click on it lists them all.
- **Open one.** `$U click button 'CPSC 411 Compiler Construction'`. Its card's prerequisites hold a `CPSC 331` button.
- **Past.** On the same card, `$U see 'Ran before in'`: how many terms and the last one. Open the section for all of them.
- **Outlines.** `$U open '?course=BIOL%20305&date=2026-12-29'`, `$U see 'Final 40%'`: the closed section `Course outlines`, its line with the tests and the term. Click it: `What the grade is made of`, `Over the terms`, `Beside other BIOL courses`, then the links and `Other terms`. `ART 311` has no such section.
- **Outlines, other cases.** `MATH 267` in Winter 2027: `LEC 1` and `LEC 2` to pick from. `BIOL 211`: the newest is of a past term and says so. `MATH 249`: `We could not read what this grade is made of`, and its link. Which course shows which case changes as outlines are posted: `data/grading/<SUBJECT>.json` has them.
- **Teacher.** `$U open '?course=CPSC%20449&date=2026-11-16'`, `$U click radio 'Winter 2027'`, `$U click link 'Janet Leahy'`, `$U see 'Search Rate My Professors'`: her staff card. `$U click button 'Close'`: the course again, still on Winter 2027. A name with "(opens in new tab)" is one we could not match, and opens the search on that site.
- **Office.** `$U open '?course=CPSC%20449'`, `$U click radio 'Winter 2027'`, `$U click link 'ICT 655'`: the map flies to the pinned room and its card opens, with `Directions` on it. No start is asked for. `$U click button Back` (or `$U ab back`) returns to the course, still in Winter 2027.
- **PASS.** `$U open '?course=ACCT%20217&date=2026-11-16'`, open the `PASS study sessions` section, click a session row (`$U tree` for its name): its room shows on the map with `Directions` on its card, and `Back` returns to the course.
- **Discord.** `$U open '?course=PHYS%20259&date=12-30'`, `$U see 'None added yet'` (the dev server starts with none), `$U click button 'Class Discord None added yet. Know one?'`, `$U fill 'Discord invite link' 'discord.gg/4vqHkUcRW5'`, `$U click button Add`, `$U see 'Added.'`: the server with its members, if that invite still lives. `discord.gg/nosuchinvite1` says Discord does not know it; a living server that does not name the course says it is checked by hand. The server's `Options` menu has `Report`, which takes it off.
- **Free.** `$U open ''`, `$U click button Courses`, click the row that starts `No prerequisites, seats open`, `$U see 'The calendar lists no prerequisites'`. A subject row then lists its courses.
- **No final.** `$U open ''`, `$U fill "$SB" 'cpsc no final exam'`, `$U see 'Only Science courses with a posted outline are covered'`: the courses under it. `no final` alone lists the subjects.

## Gotchas

- On a phone an open card covers the search results: close it before searching.
