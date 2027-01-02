# Campusfinder

A picture of the University of Calgary built from public sources and read on a 3D map, focused on the main campus and covering its other campuses where cheap: buildings, their floors and rooms, walking routes between places, and what is known about each place.

## Knowledge

**Source**:
A public record read without a login: a web page, PDF, dataset, map or aerial photo. Credited by name.
_Avoid_: Feed, provider

**Fact**:
Something a source states, as of the date it was read.
_Avoid_: Claim, info

**Guess**:
Something worked out, not stated by any source, and marked as such: on a card, dashes on exactly the guessed words. The interface may word it as "about", "likely" or "estimated". Kept apart from facts in the data.
_Avoid_: Prediction, inference

**Unknown**:
Something a card would show but its source was read and does not say, such as the floor of a food outlet. Said plainly ("floor not known", "not listed"), never left out or filled in.
_Avoid_: Missing, N/A

**Signal**:
A reading from a source that hints at something it does not state, such as classes scheduled now for how busy campus is. Shown as what it counts ("classes, not people"); a conclusion drawn from it is a guess.
_Avoid_: Metric, indicator

**Student's word**:
What one student wrote on Reddit, with the month. Not a fact, as nobody checked it, and not a guess, as somebody said it. In code: `heard`.
_Avoid_: Rumour, report (a report goes to the developer)

**Tip**:
Something useful about a place that most people do not know, from an official page or a student's word. Its place's card says it, and search finds the place by it. Kept in `scripts/places_tips.py`.
_Avoid_: Hack, secret

**How busy** (quiet, steady, busy):
The level of a building or a hall in one half hour, against its own busiest time: under a third of that is quiet, two thirds and over busy. So a small hall can be busy with fewer people than a quiet large one. A guess from the class timetable and from where people between classes eat and sit, never given as a number of people.
_Avoid_: Traffic, crowd level, occupancy (the library's own count of its floors)

**Finding**:
One thing the public records say of one place, course, faculty or the whole campus: a label, a value, its sources and date, and whether it is a fact, a signal, a guess or unknown. A signal or a guess also says how it was worked out and what would make it wrong. Typed in `schema/findings.ts`, kept in `data/findings/`.
_Avoid_: Insight, stat

## Places

**Building**:
A campus building with floorplans, identified by its campus code (e.g. `ST`, `MS`).
_Avoid_: Block, site

**Campus**:
One of the university's sites. The main campus is unnamed in the app; search results name the others (Foothills campus, Spy Hill campus, Downtown campus, Rothney Observatory).

**Floor**:
One level of a building, identified as `<building>/<level>` (e.g. `ST/F01`).
_Avoid_: Storey (except when counting levels), level (for the whole thing)

**Ground floor**:
The floor of a building that meets the street: `G1` when the building has one, otherwise `01`.

**Floor elevation**:
How far a floor sits above its building's ground floor, in metres. Stated once per floor, never derived from floor order.
_Avoid_: Level index, storey × 4

**Room**:
A named space on a floor that a person can search for and route to.
_Avoid_: Space (for the searchable thing)

**Map place**:
A destination outside any building: a bus stop, station, car park, artwork or sports field.
_Avoid_: POI, marker

**Campus place**:
Somewhere people walk to that is not found by room number: food, a café, shop, ATM, recreation or student service, vending or a residence. Indoors or out; its floor or exact spot may be unknown.
_Avoid_: POI, business

**Need**:
What someone is after, said in their own words and not by the name of a place, course or club ("fix my bike", "somewhere quiet to cry"). Search guesses which one it is for and lists it under "Maybe what you need".
_Avoid_: Intent, query (for the need itself)

**Course**:
A class the university calendar lists, identified by subject code and number (e.g. `CPSC 219`). Found in search by its code, its title or what it is about, and read on a card; it has no place, as the university does not publish class rooms. The building its lectures, labs or tutorials are probably in is a guess from past terms, shown with its odds.
_Avoid_: Class (for the catalog entry)

**Program**:
Anything the university calendar lets a student enrol in for a credential: a degree, minor, certificate, diploma or graduate specialization.
_Avoid_: Major (for the list), course

**Award**:
Money or a medal for a student: a scholarship, bursary, prize or medal (`data/student_awards.json`). A **research award** is a grant to a researcher (`data/awards.json`).
_Avoid_: Grant (for students)

**Work term**:
Four months of work inside a degree. A co-op program alternates them with study; an internship puts them in a row.

**Degree plan**:
The order in which the university calendar suggests taking a degree's courses, by year and, for most, by term. The calendar calls it a degree map. A degree may have several, one for each minor or concentration, or none. A **guide** is a PDF a faculty posts for the same purpose.
_Avoid_: Schedule, requirements

**Section**:
One offering of a course in a term (e.g. `LEC 01`), with the days and times it meets.

**Leads to**:
How a course relates to those whose prerequisites or corequisites mention it. It may be one of several options there.
_Avoid_: Required for, unlocks, named in

**Event**:
Something a club, faculty or the Students' Union has put in a public calendar, on campus, off campus or online. Found in search by its name, club or place, and read on a card; a repeating one is listed once, with its other dates on the card.
_Avoid_: Booking (for the public thing)

**Perk**:
What an event gives those who come, as its host listed it on ClubHub: free food, free stuff or credit.
_Avoid_: Benefit, freebie

**Locker bank**:
The Students' Union's rental lockers on one floor of one building, one pin on its map.
_Avoid_: Locker (for the whole bank)

**Student printer**:
A printer that takes jobs from students, paid by Unicard, at a place the university's IT lists. The library's are one place for its every floor.
_Avoid_: Print station (the library's sign for its own), Campus Print Shop (a counter that prints for you)

**Notice**:
An announcement on one of the university's own pages that names its dates, such as a closure over a holiday. Shown as printed until its last date has passed.
_Avoid_: Alert (an emergency alert is only linked to), news

**Note**:
One line someone left at a place for whoever comes next, for good. Nobody can answer it, and it carries a name only if its writer put one in.
_Avoid_: Review, comment, message

**Dated hours**:
What the building hours list prints for named dates, in its holiday column. They go before the regular week on those dates.
_Avoid_: Exception, special hours

## Routes

**Route**:
A walkable path between two places, through corridors, stairs, elevators, bridges, tunnels and outdoor walkways.
_Avoid_: Path (for the user-facing thing), directions

**Route preferences**:
How much the user avoids walking outside, stairs, elevators, climbing, cutting through rooms, going in and out, ways not known to be public, road crossings, roads and rough paths, each from "don't mind" to "never"; outside, ways not known to be public and roads can be preferred or not minded too. They combine; presets (Best, Indoors, Fewer stairs, No elevators and so on) are named settings of them. One campus graph serves every setting.
_Avoid_: Profile, mode, routing option

**Alternative route**:
The same trip found again avoiding one thing hard (outside, stairs), offered with what it costs and gains ("+1 min · 300 m less outside") when it really avoids more.

**Reach map**:
Everywhere a person can walk to from one place within some minutes, on their route preferences, drawn as coloured lines along the corridors and walkways.
_Avoid_: Isochrone, heat map

**Joined indoors**:
Buildings one can walk between, both ways, without going outside, through a card door or into a closed building. The Indoor links map mode gives each joined group a colour.
_Avoid_: Network, stay inside

**Step-free**:
Route preferences that never take stairs or outdoor steps.
_Avoid_: Wheelchair route

**Building link**:
A walkable connection between two buildings at one floor elevation, such as a bridge or tunnel.
_Avoid_: Connector, skywalk

**Exit**:
Where a building's ground-floor corridors meet the outdoor walkways. A **guessed exit** (or door) is one no source maps, placed where the plan makes it likely.
_Avoid_: Door (doors are between rooms and corridors)

**Way out**:
An exit that only lets people out, as OpenStreetMap maps it (`entrance=exit` or `emergency`). Routes leave by it and never go in by it. An **emergency exit** is taken only when it saves more than a minute's walk, and the route says so, as it may sound an alarm.
_Avoid_: One-way door

**Locked door**:
A door, exit or gate on a walkway known to need a card or key. The card is for going in: an exit, or the room a route starts in, opens from inside without one. Routes go round it, and name it when the destination is behind it. A door without the mark is unknown, not proven open.
_Avoid_: Blocked, restricted, private

**Public door**:
An exit a source shows the public goes in by: OpenStreetMap's access or main entrance, the university's map of entrances or of automatic doors, or a photo of the main entrance. Any other way in **may need a card**: a route takes one only when that saves more than two minutes' walk, and says so.
_Avoid_: Open door (open is by the hours), unlocked

**Closed area**:
An outline the university's map lists as closed for construction, with its own note. Routes go round it, and say so when no other way was found. It is on the map only while the source lists it.
_Avoid_: Construction zone, closure

**Public corridor**:
A corridor mapped as a way people walk through a building, in OpenStreetMap or on the university's Indoor Building Routes map. On a floor that has some, routes prefer them to corridors nobody mapped.
_Avoid_: Main corridor, open corridor

## Viewing

**Camera mode**:
How the user is looking at the campus: map, flight, walk, follow or drone. Exactly one is active.
_Avoid_: View state, human mode

**Walk**:
The camera mode that plays a route at eye height.

**Follow**:
The camera mode that plays a route from behind and above the walker.

**Explode**:
How far apart a building's floors are drawn, as a multiple of their real floor elevations.
_Avoid_: Floor spacing, stack gap
