# Courses

Courses are found by code and read on a card: requirements, the courses that name this one, sections and past terms.

## Sub-features

- `course-leads` lists the courses whose prerequisites name this one and opens them.
- `course-past` says which past terms had the course.
- `course-outlines` links the outlines of the newest term a course has some for, then every older term.
- `course-free` lists next term's courses with no prerequisites and open seats.

## How to get to it (user POV)

- Type a course code in the search field, pick the course.
- Tap `Courses` under the empty field, or type `courses` and tap its row, then `No prerequisites, seats open`.

## Driving it with ui.sh

Preconditions: baseline. Counts change with each data fetch: read them with `$U tree`.

- **Leads.** `$U open ''`, `$U fill "$SB" 'cpsc 331'`, `$U click button 'CPSC 331 Data Structures, Algorithms, and Their Analysis'`, `$U see 'Named in 21 courses'` (the count: `$U tree`): a closed section under the schedule, its hint one of them and how many more. A click on it lists them all.
- **Open one.** `$U click button 'CPSC 411 Compiler Construction'`. Its card's prerequisites hold a `CPSC 331` button.
- **Past.** On the same card, `$U see 'Ran before in'`: how many terms and the last one. Open the section for all of them.
- **Outlines.** Open `MATH 211`, `$U see 'Course outlines, '`: a closed section. Click it: whether the newest term is past, its links, then `Older terms`, each with its sections as links. `ACCT 217` has no such block.
- **Teacher.** `$U open '?course=CPSC%20449&date=2026-11-16'`, `$U click radio 'Winter 2027'`, `$U click link 'Janet Leahy'`, `$U see 'Search Rate My Professors'`: her staff card. `$U click button 'Close'`: the course again, still on Winter 2027. A name with "(opens in new tab)" is one we could not match, and opens the search on that site.
- **Office.** `$U open '?course=CPSC%20449'`, `$U click radio 'Winter 2027'`, `$U click link 'ICT 655'`: the map flies to the pinned room and its card opens, with `Directions` on it. No start is asked for. `$U click button Back` (or `$U ab back`) returns to the course, still in Winter 2027.
- **PASS.** `$U open '?course=ACCT%20217&date=2026-11-16'`, open the `PASS study sessions` section, click a session row (`$U tree` for its name): its room shows on the map with `Directions` on its card, and `Back` returns to the course.
- **Free.** `$U open ''`, `$U click button Courses`, click the row that starts `No prerequisites, seats open`, `$U see 'The calendar lists no prerequisites'`. A subject row then lists its courses.

## Gotchas

- On a phone an open card covers the search results: close it before searching.
