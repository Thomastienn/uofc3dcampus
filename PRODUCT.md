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
- Search over every building, room, place, washroom and elevator, in the words people use: a floor ("tfdl 3rd floor"), a room's type ("lecture hall"), nicknames ("mac hall", "tims"), needs ("counselling", "where can i nap") and typing mistakes. Every nickname has a source; building, room, residence, public art and sports facility pick by tapping it on the map or its tag; floor pick per building.
- [Explore 3D](docs/explore.md) on the main campus at eye level. Drop the person on a building or path, walk through walls, switch floors or teleport. Indoor navigation follows the floor plans. Four halls are drawn in detail on those plans, with close-guess furnishings. Third-person view adds an outdoor sculpture hunt.
- "Where am I?", a game under More in the search shortcuts and in Explore 3D: five rounds, each at a spot on the main campus with every name and map hidden (signs on the buildings stay), four on open walkways and one in a hall drawn in detail. The player walks around and marks on a plain map where they started; a round is worth 1,000 points, less 2 for every metre off. A link gives a friend the same five spots. No timer; only the best total is kept, on the device.
- Routing between two rooms over a navigation graph; route playback with map, follow and walk (first-person) views and a minimap.
- A stop on the way: Add stop on a route offers coffee, food, a washroom, water, a microwave or an ATM, up to three places each, by the minutes they add to the walk ("1 min longer") and whether they are open when the walker gets there. The minutes are the difference between the route on screen and the one a tap gives. The destination stays last. Places closed by then or behind a card door are left out, and where only a place's building is known the time is to its door.
- Closed areas: what the university's map lists as closed for construction is hatched on the map; a tap says the source's own note, the source and the day it was read. Routes go around it, and say so when there is no other way. It is gone once a new read no longer lists it; no end date is guessed. A car park in one says it is closed and is not offered under Where to park.
- Lit paths, a route option that is off by default: prefers outdoor ways with a lamp near, or that OpenStreetMap says are lit, up to three times longer. The route says how much of it has no lamp known, and that this is a guess.
- Reach map, from a room's or place's card: every mapped corridor and walkway within a walk of 1 to 20 minutes from it, coloured by the minutes. Same prices, route preferences and pace as a route; ways through a card door, into a building closed by then, or into a closed construction area, are left out.
- Meet in the middle, under More in the search shortcuts: 2 to 5 people's starting places (search, or your own position) and what to meet at (food, coffee, a study spot, any seat: study spots and benches) give the places everyone can get to, fairest first. Fairest is the shortest longest walk, in whole minutes, as nobody can meet before the last one is there; ties go to the least walking by all together. Each row says every person's minutes, by a route's own prices, preferences and pace, and the picked one's ways are drawn. Places closed when the last one gets there, ways through a card door or into a closed building, and places someone has no way to are left out. A link shares the starts and the kind, never a start at your own position.
- University dates: classes, exams, days the university is closed, enrolment, fee, award and graduation dates, as the Registrar's page prints them, by month and by kind, in search, and as a calendar to subscribe to. The site reads the page again about every 6 hours; a day the page has not set says so and is never guessed.
- Map modes, picked on the map: every building and the ground around it coloured by whether it is open, its study spots, food, classroom seats, faculty, year, height, energy use per area or seats for each washroom; the parking lots by who can park there; or the ground by its elevation.
- Sun and shade, a map mode: where direct sun reaches the ground at a time of the day, on a slider from sunrise to sunset, or how many hours of it each spot gets that day, for today and the longest and shortest day. Its card lists the nearest benches and outdoor seats in the sun and until when. Worked out from the sun's position and the shapes of the land, the buildings and the mapped trees, for a clear sky; the card says so, and what is left out.
- Past years, from 1960, picked under the map modes, then by a slider on the map: buildings first completed later are hidden, and the parking lots show the cars counted on that year's aerial photo, if there is one. A building with no known year stays and is marked. A card on the map names the year, what was completed in it and what is not shown as it was. Its play button runs the years up to today in about 37 seconds: each new building rises out of the ground in the year it was completed, with its name, and years with none pass quickly. A building with no known year never rises. Search and routes are always today's.
- Findings: what public records say of a building, room, residence, course, faculty or the whole campus, joined from many sources, under folded headings on its card (rooms and classes, people and research, access and safety, past and planned, energy and nature). Each has its date, a chart where it runs over years, and its source; one we worked out says how. "Campus in numbers", in the search shortcuts and the campus menu, shows the campus and its faculties. Search finds AEDs, help phones and street counts from them, and the counts have a layer, off by default: Busy spots, under the map modes. A course card says where its teacher's office is, as the university's own directory prints it. A building's card, and "Campus in numbers", list the single federal grants and research chairs of its departments, with a search; awards to students are left out.
- Degree plans: search, the Courses shortcut, or Degrees under More, finds a degree by field ("degree computer science", "bsc biology"), and its card says which courses the university calendar suggests for each year, and each term where the plan gives one. Each course opens its card, and closing that returns to the plan. The order is the university's suggestion and the card says so; a degree with no plan in the calendar says that too, and offers the faculty's own guide (PDF) where there is one.
- My day, under More in the search shortcuts: someone types where they have to be each week (days, start, end, room or place, a name), and the panel lists the week from today. Between two entries it says how long the break and the walk are and whether that is enough; a tap opens the walk as a route, leaving when the first one ends. In a break of 40 minutes or more it offers one food outlet and one study spot open then, close to the way, except on a day the university is closed. On top is today's next entry and when to leave, from the user's position, else from the entry before. Typing a course offers its published class times; the room is always the user's to fill in. The list stays on the device (localStorage) and is sent nowhere.
- Staff directory: search, or its Staff shortcut, finds the university's staff by name ("ann lee") or unit ("chemistry staff", "cpsc professors"), and their card says their jobs, office, university email and office phone, as the public directory prints them. No students, no mobile numbers, and nothing else the app knows of a person is joined to it (teaching times, pay, awards): each fact is public, but together they would track someone.
- Plain pages: buildings with their rooms, food, study spots, parking and academic dates as text at their own addresses, so a search engine or an AI assistant can find and quote them; each links to the map. No page is made from the staff directory.
- Layer toggles (ground, walls, shells, labels, exteriors, textures), floor spacing, map key, drone view, dev graph overlay.
- OpenStreetMap, a layer off by default: everything OSM has on the campus grounds and their edge roads. A tap lists what is at that spot; each thing opens with all its tags, the day it was last edited and the routes, turn bans and areas it is part of. Religious features are left out (`HIDDEN` in `viewer/src/osm/elements.ts`).
- Phones are GPU-limited: overlay and texture sizes are already reduced on coarse pointers.
- GPS "you are here" after a tap on Locate me, with walk-in floor tracking: the floor of the entrance the user walks in by, then elevator rides and stair walking from the motion sensors (stairs leave the floor as a guess). Indoors the dot is dead-reckoned from that entrance: steps move it along the corridors of the navigation graph, since indoor fixes are 15 to 40 m off. A user who opens the page already inside has no floor until they tap "I'm here" on the room they stand at. Any place with an exact spot has that button, outdoors too, where it holds the position while GPS is poor or blocked. Directions can start from there: "Use my location" starts the route as soon as a fix arrives; with a fix already on, the panel offers "Your location" and the rooms near it, as a more precise start.

## Brand Commitments

- Familiar map layout: map first, search on top, details and directions in a sheet, settings out of the way. The layout is a convention people already know, not the identity.
- Personal, non-commercial project.

Sourcing rules, which every feature is held to (terms in `GLOSSARY.md`):

- Public sources only. Nothing that needs a login.
- Everything publicly available about the university belongs in the app, what it publishes about its people included: who teaches a section (a course card names them, as the public class search does, with a link to search Rate My Professors; no ratings are copied in), staff directories, offices, office hours. No tracking of anyone, which covers lists that say where a named student will be, such as exam seating lists; and no guessing which room a class is in: the university took rooms off its public lists in 2023, on purpose. The building a class is probably in may be guessed from where its course, its subject or its school met in past terms, a lab also from where labs on campus met, but only in a building its subject used. Show every such guess, weak ones too, each with its odds: how often guesses like it were right when tested on later past terms (owner's decision, 2026-12-18). It is marked as a guess and made by course and kind of class, never for one section, though a course card also names who teaches each section. A class with no past to go by stays unknown. What a visitor types, such as a name and email to book a library room, goes only to the service they asked for.
- Every fact has a source and a date, and a guess is marked as a guess, and what a source does not say is marked unknown. Each card lists them under Sources.
- Guess only what does not change where someone goes: furniture such as tables and chairs. There are two exceptions. One is a class's building, above, which offers no directions. The other is the route setting Lit paths, off until someone turns it on (owner's decision, 2026-12): it guesses which paths are lit from where lamps stand, and the route card says that brightness is not measured. With it off, no lamp changes a route. Shops, stairs, doors and the layout of rooms come from a source, or stay unknown. Where a stair is and which floors it joins always comes from the plans; only the shape of its flights may be guessed, where no plan draws its steps, and the building's card says so.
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
