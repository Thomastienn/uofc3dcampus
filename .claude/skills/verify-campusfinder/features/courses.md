# Courses

Courses are found by code and read on a card: requirements, the courses that name this one, sections and past terms.

## Sub-features

- `course-leads` lists the courses whose prerequisites name this one and opens them.
- `course-past` says which past terms had the course.
- `course-outlines` links the outlines of the newest term a course has some for, then every older term.
- `course-free` lists next term's courses with no prerequisites and open seats.

## How to get to it (user POV)

- Type a course code in the search field, pick the course.
- Type `courses`, or tap `Courses` under the empty field, then `No prerequisites, seats open`.

## Driving it with ui.sh

Preconditions: baseline. Counts change with each data fetch: read them with `$U tree`.

- **Leads.** `$U open ''`, `$U fill "$SB" 'cpsc 331'`, `$U click button 'CPSC 331 Data Structures, Algorithms, and Their Analysis'`, `$U see 'Named in the prerequisites of'`: a closed section under the schedule. `$U click button 'Named in the prerequisites of 21 courses'` (the count: `$U tree`) lists them all.
- **Open one.** `$U click button 'CPSC 411 Compiler Construction'`. Its card's prerequisites hold a `CPSC 331` button.
- **Past.** On the same card, `$U see 'Ran before in'`.
- **Outlines.** Open `MATH 211`, `$U see 'Course outlines, '`: a closed section. Click it: whether the newest term is past, its links, then `Older terms`, each with its sections as links. `ACCT 217` has no such block.
- **Free.** `$U open ''`, `$U fill "$SB" 'courses'`, click the row that starts `No prerequisites, seats open`, `$U see 'The calendar lists no prerequisites'`. A subject row then lists its courses.

## Gotchas

- On a phone an open card covers the search results: close it before searching.
