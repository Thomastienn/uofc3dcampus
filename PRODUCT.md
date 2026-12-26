# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + TypeScript viewer (`viewer/`). three.js renders the 3D campus; the on-screen controls are React 19 with the Astryx design system (`@astryxdesign/core`, neutral theme). React only draws the overlay; the scene code stays plain TypeScript.

## Users

- **Primary:** a person on their phone, on the University of Calgary main campus, trying to find a room and walk to it. "Where am I, how do I get there" is the core job.
- **Secondary:** the developer on a desktop, exploring buildings in 3D and checking data (dev mode, `?dev`, navigation graph overlay).

## Product Purpose

OSINT (open-source intelligence) for one campus: what public sources, put together and dated, can tell you about the campus right now and over time. The map is the surface; the product is the picture of campus built from those sources. It began as an indoor map, and finding a room and walking to it is still the job most people open it for.

Success is:

- Finding a room and a route to it in a few taps on a phone, without the controls hiding the map.
- Learning something about a place that no single source says, and being able to see where it came from and how old it is.

## Positioning

General map apps stop at the building door and show what a business tells them. This one knows every floor and room on the main campus, routes indoors between them, and shows what can be worked out from public records about each place: how full a car park tends to be from car counts on aerial photos, how many classes are scheduled now from the public class search. It is not a Google Maps 2.0: a feature that a general map app already does well does not belong here. Live buses and departures, shared scooters and road conditions were built and removed for that reason (December 2026).

## Operating Context

- Phone in one hand, often walking outdoors; quick glances, thumbs at the bottom of the screen.
- Desktop with mouse and keyboard for exploring, the drone view (keyboard flight) and dev checks.

## Capabilities and Constraints

- Scope: the University of Calgary main campus is the focus. Other UCalgary campuses (Foothills, Spy Hill, Downtown, Rothney Observatory) are covered where it is cheap: their floor plans load, and places and scenery are added only where a source has them.
- Search over every building, room, place, washroom and elevator, in the words people use: a floor ("tfdl 3rd floor"), a room's type ("lecture hall"), nicknames ("mac hall", "tims"), needs ("counselling", "where can i nap") and typing mistakes. Every nickname has a source. Building, room, residence, public art and sports facility pick by tapping it on the map or its tag; floor pick per building.
- [Explore 3D](docs/explore.md) on the main campus at eye level. Drop the person on a building or path, walk through walls, switch floors or teleport. Indoor navigation follows the floor plans. Four halls are drawn in detail on those plans, with close-guess furnishings. Third-person view adds an outdoor sculpture hunt.
- The night sky, hidden on purpose: after dark every view that shows the sky has the brighter stars, the moon with its phase and the five planets the eye sees, where they stand over Calgary at the time shown, by published formulas good to half a degree. In Explore 3D the name of the moon, planet or constellation looked straight at shows small, and goes when one looks away. Nothing when the weather says overcast. No search entry, menu, tip or guide mentions it: people find it by looking up.
- Routing between two rooms over a navigation graph; route playback with map, follow and walk (first-person) views and a minimap.
- Spoken steps, silent on every load until the speaker button on a route is pressed: while its preview plays, or GPS follows it, each step is read aloud once, about 20 m ahead. Outside it says the distance; inside, where the position is a guess, only "Ahead". Only an English voice on the device reads, so the route goes to no speech service; a browser that has none says so and stays silent.
- A stop on the way: Add stop on a route offers coffee, food, a washroom, water, a microwave or an ATM, up to three places each, by the minutes they add to the walk and whether they are open when the walker gets there. The minutes are the difference between the route on screen and the one a tap gives. The destination stays last. Places closed by then or behind a card door are left out, and where only a place's building is known the time is to its door.
- Closed areas: what the university's map lists as closed for construction is hatched on the map; a tap says the source's own note, the source and the day it was read. Routes go around it, and say so when there is no other way. It is gone once a new read no longer lists it; no end date is guessed. A car park in one says it is closed and is not offered under Where to park.
- Reach map, from a room's or place's card: every mapped corridor and walkway within a walk of 1 to 20 minutes from it, coloured by the minutes. Same prices, route preferences and pace as a route; ways through a card door, into a building closed by then, or into a closed construction area, are left out.
- Directions sheet, from a room's or building's card: one page for guests, to print or save as a PDF. It has the place, a map with the ways on it, and for each way the minutes and its few turning points: from University station, from the nearest car park always open to the public and, for a room, from its nearest door (the main entrance where OpenStreetMap marks one). A code opens the place on the map. The host can add a title and a time, which are not saved, sent or put in the link, and can ask for ways without stairs. It is read on another day, so neither today's hours and weather nor the host's own route preferences count; the page says that doors may be locked and which ways have stairs outside.
- Meet in the middle, under More in the search shortcuts: one tap on Share my location, one link to the group, and everyone who opens it and shares too shows as a moving dot with their name (optional), with the minutes they still have to the fairest place to meet for food, coffee, study or a seat; up to 8 people, and the place is found again when one more joins. Fairest is the shortest longest walk, ties to the least walking by all, by a route's own prices and pace; places closed when the last one gets there are left out, a place someone picked by hand stays, and nobody who is there already is sent on. It is the one feature that sends a position to our server, so: nothing goes out before the user's own tap; the dialog says who sees it and for how long; off campus only "not on campus yet" goes out, never where; the room keeps the latest position of each and no earlier one, and is deleted after 2 hours or when all have left; Stop sharing is always on the card, and a chip says so while another card covers it. A phone that is locked or in another app stops sending: it shows as last seen, never as live.
- University dates: classes, exams, days the university is closed, enrolment, fee, award and graduation dates, as the Registrar's page prints them, by month and by kind, in search, and as a calendar to subscribe to. The site reads the page again about every 6 hours; a day the page has not set says so and is never guessed.
- Notices: closures and other announcements from the university's own pages, those in force or still ahead, one short row each ("Campus closure", "Reopens Mon, Jan 4"), with the words as printed, a link to the page and the day that was read a tap away; under More in the search shortcuts, or by searching "notices" or "closed". One about a single place shows on its card too. Emergency alerts are only linked to, as a late copy is worse than none. When none is known the panel says that, never that all is clear.
- Building hours: open, closed or not listed, from Campus Security's list, which the site checks for a newer issue about every hour. The dates its holiday column names go before the regular week, on cards, routes, map modes and lists alike, and a card says them in a few words from a week ahead ("Closed from Dec 24, 12:00 until Jan 4"); the plain pages print the column as it is. A day the list leaves in doubt, or one the Registrar lists as a closure and the hours list does not name, is "not listed", never open. A place inside a building closed on such a date is closed too.
- Map modes, picked on the map: every building and the ground around it coloured by whether it is open, its study spots, food, classroom seats, faculty, year, height, energy use per area or seats for each washroom; the parking lots by who can park there; or the ground by its elevation. Indoor links colours the buildings one can walk between without going outside, one colour for each joined group, and draws the ways between them, at the hour the map shows: a closed building or a card door joins nothing.
- Past years, from 1960, picked under the map modes, then by a slider on the map: buildings first completed later are hidden, and the parking lots show the cars counted on that year's aerial photo, if there is one. A building with no known year stays and is marked. A card on the map names the year, what was completed in it and what is not shown as it was. Its play button runs the years up to today in under 40 seconds: each building gets a building site, a frame, its walls and a crane, and stands in the year it was completed. The building work is an animation, the same length for all, as no source dates it; a building with no known year has none. Search and routes are always today's.
- Findings: what public records say of a building, room, residence, course, faculty or the whole campus, joined from many sources, under folded headings on its card (rooms and classes, people and research, access and safety, past and planned, energy and nature). Each has its date, a chart where it runs over years, and its source; one we worked out says how. "Campus in numbers", in the search shortcuts and the campus menu, shows the campus and its faculties. Search finds AEDs, help phones and street counts from them, and the counts have a layer, off by default: Busy spots, under the map modes. A course card says where its teacher's office is, as the university's own directory prints it. A building's card, and "Campus in numbers", list the single federal grants and research chairs of its departments, with a search; awards to students are left out.
- Degree plans: search, the Courses shortcut, or Degrees under More, finds a degree by field ("degree computer science", "bsc biology"), and its card says which courses the university calendar suggests for each year, and each term where the plan gives one. Each course opens its card, and closing that returns to the plan. The order is the university's suggestion and the card says so; a degree with no plan in the calendar says that too, and offers the faculty's own guide (PDF) where there is one.
- Weather warnings: while an Environment Canada warning, watch or advisory covers campus, or the air quality index is 7 (high risk) or more, the weather pill says so in place of the sky ("−28° · Extreme cold warning", "24° · Bad air") in the official colour, the worst first with how many more. A tap says how the official text begins, until when, and links the source. A phone, which has no weather pill, gets one on the plain map only then; with a map mode or a card open it is in Layers. The index is the newer of the City's Varsity station and Environment Canada's for Calgary, and one over 3 hours old counts as unknown. When there is none, or a source cannot be read or understood, the pill is the plain weather; the app never says all is clear.
- Student clubs: those a public page gives a room (club rooms, society offices, student media), as places found by name, short name or subject and tagged on the map; Student clubs under More pins them all. Each names its source, and the other room where two pages disagree. It is not a list of every club: the Students' Union's own list may not be read by a program. Religious and political clubs are left out.
- Staff directory: search, or its Staff shortcut, finds the university's staff by name ("ann lee") or unit ("chemistry staff", "cpsc professors"), and their card says their jobs, office, university email and office phone, as the public directory prints them. No students, no mobile numbers, and nothing else the app knows of a person is joined to it (teaching times, pay, awards): each fact is public, but together they would track someone.
- Reports: a flag on every card, in the search's More menu and in Settings' About asks "What's wrong?", and one tap on a kind sends it. Words are optional and come after; only an idea needs them. No account and no email field. The dialog says what goes with a report: the card, the browser, the screen size and the graphics setting, never the user's location. Not in Explore 3D.
- Plain pages: buildings with their rooms, food, study spots, parking and academic dates as text at their own addresses, so a search engine or an AI assistant can find and quote them; each links to the map. No page is made from the staff directory. A shared link shows a chat the name, a line and a picture of what it opens: a room or place on its floor plan, a walk between two buildings, residences or car parks on the campus map with about how long it takes (to a place outside, or with several stops, only where it ends), a building as it looks.
- Buses and CTrains that drive on the map set off by Calgary Transit's published timetable, holidays included, and none after the night's last one. On days it does not cover they run at headways from the 2025 system map. They are scenery: the app shows no departure times.
- Layer toggles (ground, walls, shells, labels, exteriors, textures), floor spacing, map key, drone view, dev graph overlay.
- OpenStreetMap, a layer off by default: everything OSM has on the campus grounds and their edge roads. A tap lists what is at that spot; each thing opens with all its tags, the day it was last edited and the routes, turn bans and areas it is part of. Religious features are left out (`HIDDEN` in `viewer/src/osm/elements.ts`).
- Phones are GPU-limited: overlay and texture sizes are already reduced on coarse pointers.
- GPS "you are here" after a tap on Locate me, with walk-in floor tracking: the floor of the entrance the user walks in by, then elevator rides and stair walking from the motion sensors (stairs leave the floor as a guess). Indoors the dot is dead-reckoned from that entrance: steps move it along the corridors of the navigation graph, since indoor fixes are 15 to 40 m off. A user who opens the page already inside has no floor until they tap "I'm here" on the room they stand at. Any place with an exact spot has that button, outdoors too, where it holds the position while GPS is poor or blocked. Directions can start from there: "Use my location" starts the route as soon as a fix arrives; with a fix already on, the panel offers "Your location" and the rooms near it, as a more precise start.

## Brand Commitments

- Familiar map layout: map first, search on top, details and directions in a sheet, settings out of the way. The layout is a convention people already know, not the identity.
- Personal, non-commercial project.

Sourcing rules, which every feature is held to (terms in `GLOSSARY.md`):

- Public sources only. Nothing that needs a login.
- Everything publicly available about the university belongs in the app, what it publishes about its people included: who teaches a section (a course card names them, as the public class search does, with a link to search Rate My Professors; no ratings are copied in), staff directories, offices, office hours. No tracking of anyone, which covers lists that say where a named student will be, such as exam seating lists; and no guessing which room a class is in: the university took rooms off its public lists in 2023, on purpose. The building a class is probably in may be guessed from where its course, its subject or its school met in past terms, weighed with where other classes of its kind on campus met, but only in a building its subject used. Show every such guess, weak ones too, each with its odds: how often guesses like it were right when tested on later past terms (owner's decision, 2026-12-18). It is marked as a guess and made by course and kind of class, never for one section, though a course card also names who teaches each section. A class with no past to go by stays unknown. What a visitor types, such as a name and email to book a library room, goes only to the service they asked for; a report goes only to the developer.
- Every fact has a source and a date, and a guess is marked as a guess, and what a source does not say is marked unknown. Each card lists them under Sources.
- Guess only what does not change where someone goes: furniture such as tables and chairs. The one exception is a class's building, above, which offers no directions. Shops, stairs, doors and the layout of rooms come from a source, or stay unknown. Where a stair is and which floors it joins always comes from the plans; only the shape of its flights may be guessed, where no plan draws its steps, and the building's card says so.
- Be polite to sources: cache, keep the request rate low, credit them.

## Evidence on Hand

Real data only: campus buildings, floor plans, rooms and graphs under `data/`. No user counts, reviews or claims exist; none should be invented.

## Product Principles

1. The map is the surface everything is read on; controls float over it and get out of its way.
2. The more a feature matters, the fewer taps it takes. Search, directions and map modes open in one tap; anything that tells you about campus takes two at most, from the search shortcuts, the map modes or a card; what fewer people look for takes one more, from the shortcuts' More menu. Settings holds only how the map looks and runs, never the only way to a feature people came for.
3. Phone first, then desktop, then dev tools.
4. Never invent places, routes or facts; say plainly when data is missing.
5. Natural things (lawns, trees, water, snow, rock) never sit in a repeating or predictable pattern, at any zoom.

## Accessibility & Inclusion

Touch targets of at least 44 px on phones, keyboard reachable controls on desktop, readable contrast over the map.
