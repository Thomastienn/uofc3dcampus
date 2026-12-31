# Search

One field finds rooms, buildings, places, courses, events and staff, by name or by what somebody needs. Picking a result opens its card and moves the map to it.

## Sub-features

- `search-room` lists rooms matching a code and opens the room's card.
- `search-need` guesses from what somebody needs, marked `Maybe what you need:`, with the known phrase a guess came from.
- `search-course` finds a course by the words of its title.
- `search-none` says plainly that nothing matches, and sends the words of the failed search once.
- `tap-room` opens the card of the room under a tap on the shown floor, off its tag too.
- `tap-building` opens the building whose roof or wall is tapped.
- `tap-place` opens the card of the residence, public art or sports facility whose model is tapped, as its tag does.
- `search-miss` keeps the building and floor when a tap lands on a corridor or beside the building: only the room's card closes.
- `search-clear` empties the field and brings the quick buttons back.
- `search-topic` pins every place of a topic from its pill on the plain map, with what is open now.
- `search-more` lists every other topic in the More menu under the empty field, by mouse, touch and keyboard.
- `search-staff` finds staff by name or unit, and lists the whole directory where only staff was asked for.
- `search-whole` opens a card with everything for Staff, Courses and Book a room, and gives a cut list a last row that opens the rest.
- `search-link` opens the same card from a shared link, or says the place was not found.
- `search-recent` lists what was done lately under the empty field, routes too, and does one again by one tap.

## How to get to it (user POV)

- Type in the search field at the top.
- Open a shared link, `?place=MS%20211`.

## Driving it with ui.sh

Preconditions: baseline.

- **Match.** `$U open ''`, `$U fill "$SB" 'MS 211'`, `$U see 'MS 211Y'`. Two rows: `MS 211`, `Classroom, 50 seats · Floor 02`, and `MS 211Y`, `Mathematical Sciences · Floor 02`.
- **Open.** `$U click button 'MS 211 Classroom, 50 seats · Floor 02'`, `$U see 'Building open'`. The card's heading is `MS 211`, with `Directions`, `3D view`, `Photos` and `I'm here` in one row, and `Parking nearby`, `How far you can walk`, `Print directions` and `Leave a note` in `More options`. The map shows floor 02 with 211 marked.
- **Proof.** `$U proof search-room`.
- **Recent.** Pick a course, then make a route from a room's card (`directions.md`) and close both, as they stay over the list of pins, then pin `coffee` with `Show all on map` and open two cafés from its list. `$U ab find label "$SB" click`: the last café only, `coffee`, `To MS 211 From ST 140`, and `Show all` for the course and `Clear recent`. The route's row brings the route back. What is saved: `localStorage["campusfinder.recent"]` (`looked` marks what was only looked at); it outlives `$U ab reload`, not `$U open`.
- **Tap in a room.** With that card open, wait until the map stands still, then `$U ab mouse move 95 340` (phone page, `PHONE=1`; `700 420` on the desktop page), `$U ab mouse down`, `$U ab mouse up` (off every tag, on the room's wall or floor), `$U see 'MS 217'`. The map centres on 217 and keeps floor 02.
- **Missed tap.** Open the `MS 211` card again and wait until the map stands still. Tap the corridor, off its `210Z` tag: `110 273` (phone page; a wall counts as the room it stands before, so stay on the corridor's floor; `700 508` on the desktop page), `$U see 'Go inside'`. The room card closes as its `Close` does: the `Mathematical Sciences` card shows and the map keeps floor 02.
- **Close the building.** `$U click button Close`, `$U see 'Explore 3D'`. The map backs out until the whole building, its `MS` tag and its neighbours show: no close-up of a roof.
- **Tap a building.** `$U open ''`, wait until the map stands still, tap `200 540` (phone page: the library's roof, off its tag), `$U see 'Taylor Family Digital Library'`. `110 330` is on the lawn 5 px off the Taylor Institute and opens it: a finger covers that gap.
- **Tap a residence or art.** Phone page, each from a fresh load (see Gotchas) once the map stands still. `$U open '#cam=-335,295,220,52,0'`, tap `232 466` (the hall's south wing, off its tag), `$U see 'Kananaskis Hall'`. `$U open '#cam=-43,86,45,40,0'`, tap `190 418` (the statue, under its tag), `$U see 'Bear'`. The card is the one a tap on the tag opens, and the tag turns red.
- **Tap a model with no card.** `$U open '#cam=100.6,-233.6,60,50,0'`, tap `195 370` (the bridge between Earth Sciences and Mathematical Sciences): no card opens, `Explore 3D` stays.
- **Need.** `$U open ''`, `$U fill "$SB" '3d print a part'`, `$U see 'For “3d printing”'`: `Taylor Family Digital Library` is the first row, under `Maybe what you need:`.
- **Guesses on the map.** `$U fill "$SB" 'free food'`, `$U see 'Food Bank'`, `$U click button 'Show all on map'`, `$U see 'guesses'`: only the guesses are pinned, and the panel says `guesses`, not `places`.
- **Course.** `$U open ''`, `$U fill "$SB" 'intro to psychology'`, `$U see 'PSYC 200'`.
- **No match.** `$U open ''`, `$U fill "$SB" 'zzqqx'`, `$U see 'Nothing matches “zzqqx”'`. 2 s later the dev server prints `missed: [ 'zzqqx', … ]` in `$(git rev-parse --git-dir)/dev/vite.log`, once per page load. An email, a student number and a search with a sure guess (`latte`) are never sent.
- **Clear.** `$U click button "Clear $SB"`, `$U see 'Washrooms'`.
- **One tap.** `PHONE=1 $U open ''`, `$U click button Food`, `$U see 'Open now'`: pins on the map, a `Food` sheet with the count and rows saying `until …`, `building until …` where only the building's hours are known, or in color `closes in …` or `closed, opens …`. `Open now` leaves only the open ones, on the map too.
- **More.** `$U open ''` (again with `PHONE=1`), `$U click searchbox "$SB"`, `$U click button More`, `$U click menuitem 'Public art'`, `$U see 'The Rock (painted)'`. By keyboard on the desktop page: Tab from the field to More, Enter opens the menu, Escape closes only it.
- **Staff.** `$U open ''`, `$U click searchbox "$SB"`, `$U click button Staff`, `$U see '4,652 people'` (the count changes with the directory), `$U click button M`, `$U see 'of 4,652'`, then `$U fill 'Search the staff' 'cpsc professors'`: rows of people, each with a job. A person's card, closed, returns to the list.
- **Whole lists.** `$U fill "$SB" lee`: 8 people, then `All … people for “lee”`, which opens the Staff card at those words. `Courses` and `Book a room` under the empty field open cards of their own; a subject's row in Courses lists its courses, and `Back` returns to the same place.
- **Link.** `$U open '?place=MS%20211'`, `$U see 'Building open'`.
- **Broken link.** `$U open '?place=zzqqx'`, `$U see 'was not found'`. The field holds `zzqqx`.

## Gotchas

- A link that differs from the open page only in `#cam` does not reload it: the last card stays and the view sits elsewhere. `$U ab open about:blank` first.
- A result's button name is its title and the line under it together, and a place's line has hours that depend on the clock. Read it from `$U tree`. The distance beside it is not part of the name.
- Courses, events and bookable rooms load on their own and can add rows later. Wait for the row you need.
