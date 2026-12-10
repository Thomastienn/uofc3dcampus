# Class schedule by room

Research note for roadmap phase 3 ("what class is this room hosting").
Question: which UCalgary sources say what class is in a room and when, can a script read them
without a login, and can a script re-read them every term?

Sources checked 2026-12-10. Rule applied: read only what is public without a login; never use
anyone's university login (roadmap decision 8). Places only, never people: instructor names are
out even where a source has them (decision 4).

## TL;DR

- **No public source maps rooms to classes.** The room-by-time schedule lives in Ad Astra and
  PeopleSoft, both behind the university's Microsoft SSO.
- **Coursedog (the calendar) is public but is a catalog only:** title, description,
  prerequisites, units, components (`LEC`, `TUT`). No sections, times or rooms. Its course page
  sends readers to the Schedule of Classes or Schedule Builder, both login only.
- **Classroom Search Tool is public:** one static page per centrally scheduled room, with
  capacity, layout, technology and accessibility details. No schedule.
- **The only route to the schedule found:** ask the Registrar's scheduling team
  (schedule@ucalgary.ca) for a per-term export, ideally as a standing URL a script may fetch
  each term. A one-off file goes stale within weeks.

## Sources

| Source | Public without login? | Holds | Re-fetchable each term? |
|---|---|---|---|
| Ad Astra, `https://ca.aaiscloud.com/UCalgary/` | No. Every page redirects to `Logon.aspx`, a SAML post to Microsoft SSO | Room booking and scheduling grids: the full room-by-time schedule | n/a |
| PeopleSoft Student Centre class search | No guest mode found (the University of Alberta has one; UCalgary does not appear to) | Sections, times, rooms | n/a |
| Schedule Builder | No. Opened from Student Centre | Sections, times, rooms | n/a |
| Coursedog catalog, `https://calendar.ucalgary.ca/` | Yes | Catalog only (see below) | Yes |
| Classroom Search Tool, `https://www.ucalgary.ca/student-services/calendar-scheduling/general-assignment-rooms/classroom-search-tool` | Yes | Room facts, one page per room: `.../classroom-search-tool/room-<building>-<number>` (e.g. `room-ab-617`) | Yes. Stable URLs. Terms of use not checked |
| Students' Union events, `https://su.ucalgary.ca/calendar/` | Yes, with an iCal feed (`?ical=1`) | SU events with locations. Not classes | Yes |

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

## Not checked

- Whether public final exam schedules list rooms.
- The Classroom Search Tool's terms of use for scripted reads.
- Whether faculty course outlines (PDFs) list times and rooms; scattered and incomplete at best.
