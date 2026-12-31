# Lists to browse

What's on, rooms to book, one's own classes, programs, awards, co-op and parking: each opens on something drawn to compare (days, hours, a week, a year, faculties, prices), and a tap on that narrows it.

## Sub-features

- `list-events` shows the events day by day, one day alone, and those with free food.
- `list-book` shows how many rooms are free on each day, then each room's free hours, and opens a room's card on that day.
- `list-classes` takes classes typed or pasted and draws the week.
- `list-programs` goes from a faculty to its programs.
- `list-awards` lists awards by amount, and those one can apply for now.
- `list-work` draws when each co-op program takes applications.
- `list-parking` lists the car parks near a building by the walk, with how full they get and the price.

## How to get to it (user POV)

- The empty search field: `Events`, `Book a room`, `Courses`, `Parking`, and the rest under `More`.
- `9 events today` among the map's buttons (the number changes; on a phone it is an icon alone).
- A shared link: `?list=events`, `book`, `courses`, `programs`, `awards`, `work`.

## Driving it with ui.sh

Preconditions: baseline. Names below are of 2026-12-30; counts and days come from live data, so read them with `$U tree`.

- **What's on.** `$U open '?list=events&date=2027-01-13'`: a group `Day` of buttons (`Friday, January 15, 19 events`). Click one: only that day stays, its bar pressed; click it again: all days are back. `$U click button 'Free food'` keeps those a calendar marks so.
- **Book a room.** `$U open '?list=book'`, `$U see 'Workrooms'`. Click a day that is not disabled, then a kind (`Workrooms 22 in TFDL · 4 people each 22 free`): a row per room with an image named by its free hours (`Free 10:00–16:00`). A click on a row opens the room's card on that day, the start times as buttons. Back returns to the list as it was.
- **A room that asks.** `$U open '?place=TFDL%20330D'`, click a start time: name, email, `How many are in your group?` as buttons, a tick for the terms. `Book …` with nothing filled in goes to the first field and books nothing. Never fill it in and press Book: that books a real room.
- **My classes.** `$U open '?date=2027-01-13'`, `$U click searchbox "$SB"`, `$U click button More`, `$U click menuitem 'My classes'`, `$U click button 'No file? Type or paste them'`, `$U fill 'Your classes, or that page copied and pasted' 'CPSC 331 L01, CPSC 331 T03, MATH 211 L01, STAT 205 L01'`, `$U click button 'Add these classes'`, `$U see 'All classes'`: the next class whole, then the week. A click on a block shows that class at the top.
- **Programs.** `$U open '?list=programs'`, `$U click button 'Science'`, `$U click button 'Minors'`, then a row. `$U click button Back` goes to the faculties. The courses do the same (`?list=courses`).
- **Awards.** `$U open '?list=awards&date=2027-01-13'`: the largest first. `$U click button 'Open now'`: the first is `Murray and Anne Fraser Entrance Award`. Click it: `Open now`, and the year with its days to apply.
- **Co-op.** `$U open '?list=work&date=2027-01-13'`: `Science Co-op` says `Open now, Jan to Feb`, `Arts Co-op` `By Oct 15`. The words are the bar's.
- **Parking.** `$U open '?b=MS'`, `$U click button 'Parking'`, `$U see 'Where to park'`, `$U see 'Lot 23'`. `$U click radio 'I have a permit'` lists the permit lots.

## Gotchas

- Booking and its days keep the real clock, whatever `date=` says. With no hour free all week the card says so and has no bars.
- A bar with stripes is a guess (how full a car park gets); a full one is read from a source.
- My classes are saved in the browser, and `$U open` clears them.
