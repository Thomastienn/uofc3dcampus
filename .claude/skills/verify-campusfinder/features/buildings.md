# Buildings and floors

A building's card gives hours, address and what is inside. The floor picker at the right opens each floor's plan on the map.

## Sub-features

- `building-card` opens from search, with hours, address and sources.
- `building-floor` shows the picked floor with its room numbers.

## How to get to it (user POV)

- Search for its name and pick it.
- Tap its tag on the map.
- Open a shared link, `?b=MSC&floor=3`.

## Driving it with ui.sh

Preconditions: baseline.

- **Search.** `$U open ''`, `$U fill "$SB" 'MacEwan Student Centre'`, `$U see 'MSC 53V'`, `$U click button 'MacEwan Student Centre MSC · Centre for Career & Personal Development · 126 m'`, `$U see 'What’s inside'`. The card says `MSC · 5 floors`, `Open until 22:00`; `402 Collegiate Blvd NW` is inside `More about this building`.
- **Menu.** `$U click button 'More options'` lists `Print directions`, `Leave a note`, `Share link`, `Report a problem`.
- **Pick a floor.** `$U proof buildings-before`, `$U click button 'Floor 03'`, `$U see 'MSC · Floor 03'`, `$U proof buildings-floor`. The picture shows floor 03's rooms (3xx numbers), and `03` is highlighted.
- **Link.** `$U open '?b=MSC&floor=3'`, `$U see 'MSC · Floor 03'`.
- **Classes with none on.** `$U open '?b=ST&time=14:00&date=2026-12-30'`, `$U see 'None now'`. The fold is `Classes here`; opened, it starts with `Next in the schedule: Jan 11`. On `date=2027-01-19` it is `Classes today`.

## Gotchas

- The tags on the map are outside `$U tree`. Not driven here; `$U ab snapshot -i` lists them.
- The distance at the end of the result's name (`126 m`) is from the middle of the view: read it from `$U tree` if the click finds no match.
