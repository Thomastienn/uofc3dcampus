# Offices, units and office hours

Answer to GitHub issue #21, "Offices and office hours: find a public source". Read 2026-12-21.

## Answer

| Question | Answer | In the app's data |
| --- | --- | --- |
| Which unit or service desk is in which room | Yes. Units print it on their contact pages, and about half print weekday hours too. | 92 units in 78 rooms, 52 with hours: `data/findings/units.json` |
| Where an instructor's office is | Yes, for about a third. | 458 of the 1,492 people who teach on the main campus in Fall 2026 or Winter 2027, 441 of them with a room on our plans: `data/instructor_offices.json` |
| When an instructor holds office hours | No usable source. | None |

## Office hours: no

342 course outlines were read: 255 from Science (Fall 2026), 60 from Social Work and 27 from Architecture, Planning and
Landscape (Winter 2026 to Winter 2027). Five print a day and a time. The Social Work and Architecture outlines have an
office hours field in 82 of 87, and most say "by appointment". Other faculties' outlines are not on public pages we found.
No public page lists office hours, so the course card should not show any.

## Sources used

| Source | What it has | How often it changes |
| --- | --- | --- |
| [UCalgary Profiles](https://profiles.ucalgary.ca/people-directory) | One page a person, with title, unit and often an office | No date on the page. People edit their own |
| [Haskayne directory](https://haskayne.ucalgary.ca/contacts/directory) | All of the business school on one page, most with a room | No date found |
| Unit contact pages, listed one by one in `data/records/units_manual.json` | Room and often weekday hours | No date. Hours can change by term |

## How instructors were matched

- Only names already in the public class search are looked up. The staff directory in search is a separate file,
  `data/staff.json` (`scripts/fetch_staff.py`), and the two are not joined.
- Since 2026-12-29 a teacher's name on a course card opens their staff card: `scripts/build_instructor_staff.py` matches 1,009 of
  the 1,492 by the same rules, subject by subject. Rate My Professors is only linked to, as a search: its `robots.txt` bars all but
  named search engines, and its terms bar scripts. One search page was opened before that was read.
- 1,085 Profiles pages carry the name of one instructor each. A page counts only when its unit teaches a subject the person
  teaches. A name with two pages, a page with a student title and a page whose unit does not fit are left out.
- Kept from a page: title, unit, building, room, address of the page, day it was read. Nothing else.
- A random 30 matches were read by hand: person, unit and subject fitted in all 30. The reading used the same pages, so it
  tests the matching, not whether the page is up to date.
- Where the two directories disagree, both offices are kept, the second under "also". Six people have a different room in each.
- The room is the one on our plan. "SH 350-8" is a desk in SH 350 and is kept as 350. 17 offices have a building only,
  because our plan lacks the room or it is at the Foothills campus.

## Not known

- Whether anyone is still in the room their page prints. Nothing was checked on site.
- Offices of the other two thirds: no page, no office on it, or the match was not safe.
- Rooms that unit pages print and our plans lack: ENE 231, ES 180, MFH 2380, MSC 276, MT 230, MT 820, PF 4280, SS 102,
  SS 856, SS 1350. The building's card names them.

Both are read again by themselves: `scripts/fetch_instructor_offices.py` and `scripts/fetch_page_facts.py` (`docs/auto-refresh.md`).
