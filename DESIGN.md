---
name: Campus Finder
description: A University of Calgary campus map with indoor directions and a first-person view of main campus, built from public sources.
colors:
  route-orange: "#c2410c"
  route-orange-muted: "#ebcdc3"
  route-orange-text: "#a02f00"
  walker-blue: "#1d4ed8"
  card-white: "#ffffff"
  body-gray: "#f1f1f1"
  selected-gray: "#e2e2e2"
  ink: "#000000"
  ink-secondary: "#474747"
  hairline: "#00000014"
typography:
  headline:
    fontFamily: "Figtree, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
  title:
    fontFamily: "Figtree, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
    lineHeight: 1.4118
  body:
    fontFamily: "Figtree, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  body-large:
    fontFamily: "Figtree, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    fontFeature: "\"tnum\""
  supporting:
    fontFamily: "Figtree, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
  map-tag:
    fontFamily: "Figtree, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1
rounded:
  inner: "0.375rem"
  element: "0.625rem"
  container: "0.75rem"
  full: "9999px"
spacing:
  half: "0.125rem"
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.25rem"
components:
  search-bar:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.container}"
    padding: "{spacing.2}"
  floating-card:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.container}"
    padding: "{spacing.4}"
    width: "25rem"
  bottom-sheet:
    backgroundColor: "{colors.card-white}"
    padding: "{spacing.4}"
  button-primary:
    backgroundColor: "{colors.route-orange}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.element}"
  icon-button-ghost:
    textColor: "{colors.ink}"
    rounded: "{rounded.element}"
  floor-switcher:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.container}"
    padding: "{spacing.half}"
  floor-switcher-selected:
    backgroundColor: "{colors.selected-gray}"
    textColor: "{colors.ink}"
    rounded: "{rounded.element}"
  segmented-control:
    backgroundColor: "{colors.body-gray}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.element}"
  segmented-control-selected:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink}"
  map-tag:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink}"
    typography: "{typography.map-tag}"
    rounded: "{rounded.full}"
    padding: "0 0.5rem"
    height: "1.5rem"
  map-tag-room:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.inner}"
    padding: "0.0625rem 0.25rem"
  map-tag-pin:
    backgroundColor: "{colors.route-orange}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.full}"
    padding: "0 0.75rem"
    height: "1.75rem"
  minimap:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.container}"
    size: "180px"
---

# Design System: Campus Finder

## Overview

**Creative North Star: "The Map Owns the Screen"**

Start on a tilted 3D map of campus, on a phone on the flat 2D one, which draws less for the battery; once someone picks 2D or 3D, that is where they start. Search sits at the top, the selected place opens in a card or phone sheet, and the floor switcher sits on the right. Layers and Locate me share a card at bottom right with the 2D or 3D button, with zoom and weather beside them where there is room. Explore 3D swaps these controls for a first-person view with its own search and map.

The Astryx neutral theme uses route orange for primary actions and the paths they start. The Theme setting makes the overlay light or dark; on Auto, its default, it follows the scene's clock: with Sky and seasons on, cards turn dark at night and gray fills take a hint of the season, and with it off the overlay stays light and neutral. Light and Dark reach the map too: with Sky and seasons off its colours stay or dim to a blue dusk (`viewer/src/lighting/plainLight.ts`), with it on an Auto time of day turns to noon or night.

**Key Characteristics:**
- Elevated cards over a full-bleed map.
- The icon (`viewer/icon.svg`): a map pin that is also the U of C dino. Its white mouth is the Rockies, its neck the pin's tip. U of C red and gold on a white tile, no university logo copied.
- Lucide line icons at 18 px (16 px inside text buttons).
- Map tags are white chips in the overlay's own type, so map and panels read as one app.
- The camera recentres the map in the area the overlay leaves uncovered.

## Colors

Neutral white-and-gray surfaces with one warm accent and one blue position mark.

### Primary
- **Route Orange** (route-orange): the drawn route line, the primary button, the play button, slider thumb and fill, focus outline, and the destination pin tag. Muted tint (route-orange-muted) and darker text tint (route-orange-text) come from the theme ramp.

### Secondary
- **Walker Blue** (walker-blue): only position marks: the arrow in the route preview puck, the GPS you-are-here dot (solid, white-ringed, fixed about 20 px on screen, on a 15% accuracy disc) and the walker's minimap arrow. It means "you / the walker", never an action.

### Neutral
- **Card White** (card-white): every overlay surface: search bar, details card, sheet, floor switcher, minimap, dialog.
- **Body Gray** (body-gray): segmented-control track and muted fills.
- **Selected Gray** (selected-gray): the selected floor in the switcher.
- **Ink** (ink) and **Ink Secondary** (ink-secondary): titles and body; subtitles, distances, hints.
- **Hairline** (hairline): Astryx's 8% black border on inputs and dividers.

### Named Rules
**The One Accent Rule.** Use route orange to guide action and show progress. The map floor switcher, segmented controls and picture tiles mark the picked one in neutral ink. Building hover and Explore's current choices use the accent.

**The Blue Is Position Rule.** Walker blue is reserved for the walker's position; no control uses it.

**The Topic Hue Rule.** A topic keeps one hue everywhere: its map pin, its search row, its shortcut. A row has its kind's icon where its list mixes kinds or puts them on the map, whose pins are the same icons; a list of one kind, as staff, awards and car parks, has none. The lines of a card and of Settings have gray icons, so there colour is left for a state. Use the theme's paired tints (`--color-background-*` under `--color-icon-*`) through `Disc` (`viewer/src/ui/card/Disc.tsx`); a place's hue is its pin's (`HUES` in `SpotItem.tsx`, held to the pin CSS by a test). Food, coffee and notices orange, washrooms, study and services purple, parking gray, events pink, courses blue, booking green, staff teal, dates red, busy and numbers cyan. Hue only says what kind of thing it is; a state (open, closed, full) is always said in words too.

**The Answer First Rule.** A card opens on what people came for: open or closed, when, how long, how many. The rest waits in folds that say what is in them. Prefer an icon, a bar or a number to a sentence, and never hide a guess's dashes, a date or a source to save room.

**The First Look Rule.** Someone who sees a screen for the first time gets it in two seconds, and nothing is lost for who wants more.
- A card is a fact sheet, the same for a room, a shop, a car park and a building: its name, one line under it, one row of at most five actions, its state, then one line for each fact and, last, how many sources it has and how many of them are guesses. A line is a gray icon, what it is about and, at its end, the answer. It is one line at 390 px, and it opens where there is more to say.
- What every row shares is said once above them, or not at all: an icon, a building or a unit stands in the rows only where it differs. No sentence restates its title.
- The state comes first, and its word is the only one in colour: "Open until 20:00", "Closed, opens Mon 07:00". A small chart is the other place for colour. Everything else is ink and gray.
- A control that does nothing yet is not shown (the sky's settings while the sky is off). Three filters or more of different sorts stand behind one button; the kinds of one list stay in view as a row of chips.
- An empty list or a search with no match says so in a few words, then gives the next useful thing to tap: four searches to try, the areas closed now, how to leave the first note.
- The rest is a tap away in one of three places: behind its own line, in the More line, whose hint names what is in it, or in the header's menu. How a number was made waits behind the guess itself or under Sources. The dashes, the date of what ages, and warnings about doors, closures and safety stay in view, short.

**The Show It Rule.** What has a size, a time or a place is drawn, and two or three words beside it say what it comes to. A picture takes the place of its sentence, it does not stand next to it.

| The fact | Draw | Seen on |
|---|---|---|
| how full, how much of a whole | one bar, its number at the end | library floors, parking lots |
| which of a few is biggest | a bar each, on one scale | students per faculty |
| how it goes over a day | a bar an hour, now lit; opened, the chart with the slider (`DayChart`) | How busy, the classes on now |
| which hours are free | a bar from the first hour to the last, the free ones filled, the times over the first bar | each room to book |
| how much each day ahead has | a bar a day; a tap leaves that day's rows (`DayStrip`) | Events, Book a room |
| someone's own week | a timetable to the hour with a line at now; a tap shows the class whole above it (`Week`) | My classes |
| which part of the year | the twelve months from this one, the days to act in filled and named (`YearStrip`) | when to apply for co-op or an award |
| where we are in a longer time | that time as one bar, cut into its parts, today marked | the term on University dates |
| how it went over the years | a line | findings (`SeriesChart`) |
| the way there | the strip of outside and inside, stairs and elevators on it | a route |
| on which days | five marks, those days filled | course sections |
| where it is | the map: a pin, an outline, a colour | every map mode |
| what kind it is | its icon in its topic's hue | search rows, dates |
| what a choice looks like | each choice as a real picture of itself (`Tiles`) | theme, graphics level |
| what to press, one after another | each button's own icon and name, a chevron between (`Taps`) | Add to Home Screen, where to leave a note |
| how to move | the keys as they lie, the mouse with the part to use in orange | Explore 3D's help |
| when things were built | a bar a year over the slider, those still to come in orange | a past year |
| what was not there yet | its footprint on the ground in the same orange, with the year it came | a past year |
| the one number people came for | that number, large | minutes of a walk, a lot's fee |

- What is drawn to be compared is also what is tapped: the day, the hour or the class itself, not a menu beside it. Before you draw, look for one of these to use again.
- Words stay for names, prices, warnings and yes or no, and for one small number ("1 elevator").
- An icon alone only where everyone knows it (close, back, search). Else its word stands with it.
- The picture's own name, for a screen reader, is the whole sentence: "Busy now, quieter from 15:00".
- A guess is striped. Where stripes are too fine to see, the word beside the picture has the dashes.
- If someone needs a key or a second look to read it, words were better.

`node viewer/scripts/first-look.mjs <app url> <out dir>` photographs the screens listed in its `SURFACES` as they open, on a phone and a desktop, and counts their words, controls and lines; `--compare` puts two runs side by side. It fails where a phone's screen says more words than `viewer/scripts/first-look.json` allows it, where a card's last line is not its sources, and where a row holds more than five actions. CI runs it on the screens people see most. A new card or list goes on that list.

**The Dashes Are A Guess Rule.** Dashes on a card touch the words we worked out and no others (`Guess`, `viewer/src/ui/card/Guess.tsx`); what has none is as a source states it. Never a "Guess" tag beside a row or on a heading: it cannot say which part it means, and people read a guessed building as a guessed time. A guess that stands on its own is a dashed pill with an icon for what is guessed (a pin: where, a clock: when), its odds inside it. A guess inside a line is underlined, only its own words ("<u>Plenty of room</u> at midday"). A bar of a guess is striped. A tap says what is guessed, what is not, and why; inside something that is itself tapped, the dashes stand alone. Words that name the unsure part themselves ("floor 1 (floor not confirmed)") need none. Dashes mean nothing else on text or an outline in a card; lines of a chart may still be dashed to tell them apart.

## Typography

**Body Font:** Figtree (with -apple-system, Segoe UI, Roboto fallbacks), from the Astryx neutral theme.

**Character:** Figtree carries every word, overlay and map tags alike, in a quiet, rounded sans.

### Hierarchy
- **Headline** (600, 1.25rem): panel titles, a room or building name (Heading level 2).
- **Big number** (tabular, the largest text on its card): the walking time on a route. Distance and arrival time sit beside it in secondary ink.
- **Body** (400, 0.875rem; 1rem on coarse pointers under 1024 px): labels, list items, subtitles in Ink Secondary.
- **Supporting** (400, 0.75rem): gesture and keyboard hints under a control.
- **Map tag** (700, 12px `--font-size-sm`): building codes; the full building name beside it is 500 in Ink Secondary. Room numbers and POI names are 600; stop route numbers are 700 at `--font-size-xs`.

### Named Rules
**The One Type World Rule.** Map tags and panels share the theme's type tokens (`--font-family-body`, `--font-size-sm`, `--color-text-primary`); no layer brings its own font.

**The Tabular Distance Rule.** Any changing number (metres, minutes, node counts) uses tabular figures.

## Layout

Everything is absolutely placed over the full-bleed canvas; the overlay layer ignores the pointer except where it draws.

- **Desktop (over 640 px)** uses a 25rem column inset 1rem at top left. Search stays above status and scrolling details. The floor switcher centres vertically on the right, up to 50dvh. The route minimap is 180 px square at top right. Above 840 px, zoom buttons sit beside the map controls outside route and drone views.
- **Phone (640 px and under)** uses a compact search across the top, inset 0.5rem and clear of the safe area. A non-modal bottom sheet opens low, down to the place's key facts or the route's first step, so the map above stays readable. A swipe up on the handle or the card moves it with the finger and it glides on to its content's height; a tap on the handle does the same. Its folded height follows the selected place's actions or the route summary. What opens at the lower edge scrolls into view. Floors and map controls fit above the sheet. The route minimap shrinks to 120 px below search and hides in Map view.
- **Rhythm:** Astryx 0.25rem steps. Stacks use gaps of 0.5rem (lists, rows), 0.75rem (route and directions panels), 1rem (place panel, settings), 1.25rem between settings sections. Card and sheet padding 1rem.
- **Map centring:** the overlay reports the edges it covers (sheet height on phones, card right edge plus 16 px on desktop), and the camera centres in the rest. A route is framed to end short of the floor list as well.

## Elevation & Depth

Use Astryx's layered shadows to separate controls from the map. Details and Explore panels rise slightly as they appear over 150 ms. Skip this motion when reduced motion is requested.

### Shadow Vocabulary
- **Medium** (`--shadow-med`) for search, details, map controls, minimaps and hovered building tags.
- **Low** (`--shadow-low`) for status and building tags.
- **High** (`--shadow-high`) for the picked room pin, Explore panels and the expanded teleport map. Room number tags stay flat.

### Named Rules
**The Float Rule.** Use the theme's card surface for persistent controls so they stay legible in daylight and at night.

## Shapes

Gently rounded throughout: containers 0.75rem, controls 0.625rem, slider thumb fully round. Building, POI and pin tags are full pills; room numbers use the inner radius (0.375rem).

## Components

### Buttons
- **Shape:** gently curved (element radius).
- **Primary:** route orange fill, white text or icon, Lucide icon at 16-18 px. Used once per panel (Directions, Play/Pause).
- **Ghost icon buttons:** Settings (inside the search bar), Back, Close; no fill at rest.
- **Action row** (`viewer/src/ui/card/ActionRow.tsx`): what most people do next with a card's thing, in one row of at most five: a 3rem round icon over one or two short words, the first filled orange, the rest gray. The whole column takes the tap; the tooltip says it in full. Never a second row but where three have to share one (below, Building and place actions): what does not fit is in the header's menu.
- **Fold** and **Fact** (`viewer/src/ui/card/Fold.tsx`): a card's line: a gray 20 px icon, its name and, at the line's end, the answer ("2 elevators, 4 washrooms"). A Fold opens to what stands behind it, a Fact has no more to say; their answers end in one column. A second, gray line under it only for what changes the answer (a car park's price after 18:00). Name and hint fit 390 px together: the most useful parts first, then how many more there are where that fits too (`fit` in `viewer/src/campus/facts/hints.ts`). Where they do not, as with large text, the hint goes under the name, on two lines at most. "None yet" and "Not listed" are answers; no answer at all only where the name says it ("Wheelchair accessible").
- **Filter** (`ui-filter` in `viewer/src/ui/map.css`): a gray pill over a list, green once it is on, the same in every list. A word without a fill reads as text, not as something to press.
- **Explore 3D:** a ghost button with a walking icon, in the same pill card as the map controls under it. Dragged onto the map, it becomes the orange pin tag, its point where you will land.
- **Size:** "lg" on touch or narrow screens, "md" otherwise.
- **Touch size:** on a touch screen every overlay control has a hit area of at least 44 by 44 px. "lg" is drawn 36 px, so keep 8 px between two controls: Astryx grows each hit area into half of that gap. Where there is no gap to grow into (stacked rows, the edge of a scrolling strip), draw the row 44 px tall. These rules are in the `pointer: coarse` blocks of `viewer/src/ui/map.css`, `viewer/src/ui/overlay.css` and `viewer/src/campus/tags.css`.

### Search Bar
On the plain map five white pills in one row stand for the places everyone looks for: Food, Washrooms, Study, Coffee, Parking (`PILLS` in `viewer/src/ui/search/topics.ts`). From 960 px on they are beside the search card, below that under it. On a phone the row scrolls sideways, the last pill cut off to say so. They go away while a card, a route or a past year is open. A place topic takes one tap: every match pinned on the map, and a low sheet with the count, an "Open now" filter where some are not open ("Public now" for car parks, whose rows say the price), and the nearest first. A row is its kind's icon, its name, one line that starts with whether it is open, in colour, then says where it is, and its distance at the end. A list of 100 places or more in buildings (study spots, washrooms) has a row for each building, which opens to its places. While a list is open its pins are the only places on the map, each the icon its row has. The first eight have their names beside them where there is room, pins that would cover each other are one disc with their count, and with more than 60 none has its name until the map is close (`viewer/src/map/places/shown.ts`). Study alone starts with the best five places once the position is known (`viewer/src/ui/search/studyPick.ts`: the walk, how long it stays open, how full the library floor is, desks before classrooms), then the buildings, nearest first. The search card is one row, the field and Settings. On a desktop the campus picker stands under the field only while the map is away from the main campus, as the way back; Settings has the choice at any time.

Focus an empty field to see up to three places used lately, then the topics as an icon grid, four to a row, and, last, More. More opens a menu, in sections with Campus first (How busy?, Meet in the middle, clubs), of everything else search finds, and ends in Campus in numbers and Report a problem: a new topic goes there and not on the map, so none is found only by knowing its word.

Press `/` to focus search. Up and Down move through results, Enter opens the first match from the field, and Escape dismisses search. Keep the field responsive while results update. Results scroll within the card, up to 22rem or 38dvh on phones. Offer “Show all on map” for multiple places.

- **Nearby** lists the three shortest walks for a chosen amenity from GPS, the selection or a searched start. The kinds are coloured tiles; the minutes stand large at the row's end. Without a start, offer "Use my location" right there. A pick starts directions.
- **How busy?** has the answer as its title ("Busy now, quieter from 15:30"), then attendance in half-hour steps with now marked. A tap, drag or arrow key moves across the bars, each in its level's colour on the How busy map mode, and the map behind shows every building and hall at the picked time. It opens on today even with no classes on ("No classes today"), when a button beside the key goes to the next weekday that has some, and a date field beside it to any day up to the term's last classes, at the time picked before or else that day's busiest; once a time is picked, the button goes back to now. The key (quiet green, steady amber, busy red) is a dashed pill, as those words are our estimate and the student numbers are not. Show the biggest classes and explain the estimate, folded. Closing it gives the map back the mode it had, unless a building was picked on it. Hide this shortcut and Nearby during a route.
- **Dates** leads with the term as one bar (`viewer/src/dates/strips/TermStrip.tsx`): its classes, break and exams in proportion, today marked on it, each part's name and days under it. Then it reads as an agenda, each kind with its own icon and hue on the filter chips and, while all kinds show, on the rows: a month heading, then one row per day with the day at its left, so no row repeats its date or term. Show two months, the rest behind "Show later dates"; one kind shows whole, without the bar. Say how far off the next day is, and any other only in its last two weeks. The calendar subscription is in the header's menu and opens under the title.
- **Events** leads with the days ahead as bars (`DayStrip`), as high as each has events, and Later as the last. With no day picked the days follow one another under headings; a tap on a bar leaves that day's events, a second tap brings the rest back. A row has the time at its left ("Now" in green), the event and its place, and at its end what it gives for free, where a calendar says so. Free food is the only filter.
- **Book a room** leads with the same bars, as high as each day has rooms free, the first with any picked. Under them a row per kind of room: its icon, how many there are and for how many people, and how many are free on the day, the kinds with some free first. A kind opens to its rooms, those free first, each with its free hours as a bar under one row of times. A room whose hours did not come says "Not loaded", never that it is taken. A room's card (`viewer/src/booking/BookCard.tsx`) has the bars for its own hours, then its free times as chips; what is taken is left out, never crossed out. The rest shows once a time is picked, and only what that booking asks: 1 or 2 hours where both are free, name and email the first time, the room's own questions (chips for a few answers, ticks in plain text), the terms in a fold. Everything asked is needed, so only what may be left out is marked. Book goes to the first answer missing. A room booked on another site has the same bars and times, each time a link there, and that site's steps in one line.
- **My classes** leads with the next class whole, its actions under it, then the week as a timetable (`viewer/src/courses/mine/Week.tsx`), a column a day, a block a class, a line at now. A tap on a block shows that class in the first one's place. A class that is a tight walk from the one before has footprints on its block. The building picker starts with our guess, dashed. Remove all leaves an Undo. With classes saved in two or more open terms, the term switch is under the header, on the next class's term.
- **Parking**, near a building or everywhere, has a row per lot: its name, with what it costs at the end of that line, semibold; then how full it likely gets as a striped bar (`viewer/src/map/places/parking/LotRow.tsx`) and how far it is, and under the price what limits it or whose permit it takes. For someone with a permit it is the permit's price. A lot no page lists says "No price listed" in secondary ink. What the bars mean is said once, over them. A lot open to nobody now has its price in secondary ink.
- **Scholarships and awards** reads as a price list: the amount in a column of its own at the left, the largest first, then the award and when it closes. Filters stand behind one button, Open now beside it. An award's card has its actions first, as every card, then whether one can apply now, the year with its days to apply in green (`YearStrip`), then who it is for; how to apply, what it asks and who gave it are folds. **Co-op** has the same year bar on each program's row, so all of them compare at a glance.
- **Student clubs** opens on the categories the clubs chose on the Students' Union's list, as icons in search's grid with a short word each, the largest first, then the clubs with a room. A row is one line: the icon of its first category, the club and its room as a small token; in a list that is all of one category, no icon. A tap opens a row in place: what the club does in its own words, quoted, its table while a Clubs Week is on, its coming events and its page. A tap on an icon lists its clubs, on All clubs the whole list under letters. Showing the rooms on the map is in the header's menu, and the list's source is one line at the end. "University of Calgary" before a name and initials after it are left off.
- **Courses** open by code on the schedule of the term: a row per section with its days as five marks, its time, its seats at the end (gray while there are some, a coloured word on a wait list or closed) and who teaches it, a name in the link colour where it opens their staff card and in ink with the new-tab icon where it leaves the app; three of a kind, then "Show all". The columns line up across the kinds. Beside each kind's heading a dashed pill with a pin holds the guessed building, its name and odds; the code and why are a tap away. The day the seats were read stands on the term's line, or under the term switch. Then closed lines, each with a short answer: the prerequisites, the next deadline (what is due and when, a row per day left once open), outlines, the courses that name this one, PASS around its term. Prerequisites open to a row per clause, the amount in bold, its courses as chips under it, those no longer offered in one quiet line. Clauses that are all needed are numbered, and words that can be read two ways stay as the calendar has them. The term switch (`viewer/src/courses/TermPick.tsx`, the same on every card) is buttons for two or three terms and a menu for more. The courses that name this one come first when they run in the term after the one shown (say "leads to", never "needed for", since the course may be one of several options). PASS study sessions say their own term: a row per session, the whole row showing its room on the map. Say they are not classes, and outside their term say so first, with no links. More holds the description and, as folds, the antirequisites, past terms and usual times (each term not posted yet over a dashed pill with a clock), what records say and PASS once its term is over. The sources are the last line. The list of all courses opens on the faculties (`viewer/src/courses/degrees/FacultyTiles.tsx`) as icons in search's grid, in the hues of the map's Faculty mode; one opens to its subjects, and All subjects, A to Z is a button under them. Above the faculties are short buttons, two by two: On now, Programs, No prerequisites and No final exam. On now says how many classes are on and opens the day's as bars to slide over; it is not there on a day without classes. No prerequisites lists a term's undergraduate courses with a seat, under the day the seats were read. Both lists open on next term, with the term switch over them. No final exam says over its courses how many outlines it goes by and that only Science is covered. "Study sessions today" sits there too, only on a day with some.
- **Course outline** is a fold of the course card whose closed line already answers: "Final 40%, 2 midterms", with the term where it is not the one shown ("Final 25%, Winter 2025"). Open, it says first whose term it is, in bold when it is not the term shown. Then the grade as the findings' bars, one per part in the printed order, tinted to its share of the whole 100% and not of the biggest part. A test with a day has it in bold behind a calendar icon, its time beside it; other parts have theirs in small secondary ink. The letters are one row of eleven small columns. Printed words are as they are when short; long ones stand in quotes, cut after a whole word, and a tap anywhere on them opens the rest. What the outlines say together comes after what this one says: a bar for the final of each run of terms with the same grade, what the rest was under it, then two bars, this course and the middle one of its subject. They are counted and not guessed, so they have no dashes, and a line under them says from how many. The links come last.
- **Programs** open on the same faculties as the courses do. A faculty has a row per field of study with a small button for each way to take it (BSc, Minor), and a chip per kind above them.
- **Degrees** read as a list to tick off, one year at a time: a switch for the year, then each term under a blue Disc with its season, a row per course with the code semibold in a column of its own and the title in secondary ink. Where one of several is enough, they share one muted box headed "One of". What is no single course has its units at the row's end, said once with a count when it comes again ("2 × 3 units"), and opens to its list where the calendar gives one. One quiet line over the terms says the order is only suggested, and that the faculty's guide can differ where there is one. The plan's notes on that year, the guides with the calendar's page, and the plan's own words are folds. A plan picker shows only where a degree has several. A program with no plan shows its guides and the calendar's page as rows, without a fold.

### Report
A 22rem dialog on every screen: four kinds as big tiles, a Disc over two or three words. A tap sends at once and the title says "Sent, thank you!"; one optional text field follows, with one orange button that reads Done, or Send once something is typed. Under the tiles three short lines say what a tap sends, and that the location is never in it. Keep it to that: no required field, no second question.

### Settings & Defaults
Use a 30rem dialog on desktop and a tall bottom sheet on phones, with three tabs: Map, Graphics and About. A tab opens on what people come for, then closed folds under dividers: a gray icon, the name, and as its hint the current choice or how many are on. Controls stand inside the folds.

- **A choice that shows on the map is picked by its picture** (`Tiles`): the theme and the graphics level, each a real view of the map, the picked one in a dark ring. The pictures are `viewer/levels/`, taken by `node scripts/level-pics.ts`: run it again when a level looks different.
- **A choice of a few words shows them all** (`Segments`), an icon over each where it says something: a time of day, a season, the weather, a size. No list to open.
- **What the map draws is a pill per kind** (`Pills`) with the mark it has there: a tap hides it, and it turns gray with a crossed eye. How far apart and with which walls an opened building stands is a small drawing that follows its switches and slider.
- A choice that needs a switch shows once that switch is on. Where it needs one from elsewhere, a line names it and a button turns it on (`Needs`): never "see the other tab".
- Sources are rows that open their link, in folds.

- **Graphics** defaults to Very low on every device, to keep the map smooth and the focus on finding places. Auto stays at Very low on phones; on desktop it starts at High, reuses a learned level and steps down if movement stays slow. Each level adds one kind of thing to the one below: Low the real buildings, on the plain map and held still; Medium the aerial ground, finer buildings and moving scenery at 30 frames a second; High the lighting, the finest models and every tree and car. Very low switches Sky and seasons, Textures and Scenery off; each is a switch of its own, so one can be on alone. Very low in 2D is a plain flat map, to spare the battery: no shadows, hills or roof shapes, each building one even colour with a thin blue-gray line round it. Trees, Parked cars, Traffic and the other kinds of scenery stand under Scenery while it is on; keep the other adjustments under Advanced graphics. One of them changed is a mix of the user's own: no picture has the ring, Advanced graphics says so, and offers it again after a level is picked.
- **Time of day** and **Season** default to Auto, which follows Calgary's clock, calendar and weather. Users can pin a particular light or season, and a **Weather** for the map alone: the weather pill and routes keep the real one, and so does the snow on the ground. They stand under Sky and seasons while it is on.
- **Theme** heads the Map tab: Auto, Device (as the phone or computer is set), Light or Dark, at every graphics level.
- **Label size** (Small, Normal, Large) heads the Labels fold. **Look speed** and **Field of view** are for Explore 3D, in Graphics.
- Every setting is kept for the next visit. **Reset settings** ends the Map tab and asks for a second tap.

### Cards / Containers
- **Corner Style:** container radius.
- **Background:** card white.
- **Shadow Strategy:** medium elevation (see Elevation).
- **Internal Padding:** 1rem.
- **Header** (`viewer/src/ui/Header.tsx`) with optional Back on the left, a headline and one secondary line, then More options (three dots) and Close. The menu holds what is seldom needed, in words: the card's own rare actions (Print directions, and those its row has no room for), then Share link where the card has a link, and Report a problem, which every card has. A place opened from a card or a list (a course, someone of the staff, the clubs) has Back to it, with its term, page or search kept, and the list as high and as far down as it was left; the browser's Back does the same. Close leaves them all for the map. The new card's title takes the focus.
- **A room or place named on any card or list** shows on the map when picked, never Directions: that asks for a start first, and is one tap away on the place's own card. Nearby and Parking are the exceptions: they list walks whose start is known, so a pick starts the route.
- **Building and place actions** keep Directions first. A building offers Go inside and Parking; a place 3D view, Photos, Rent, Parking, I'm here and Reach, in that order, as far as they apply and five fit (`ACTS` in `PlacePanel.tsx`). On a 320 px phone or with large text three share a row; the icon grids (`ui-tiles`) go from four to three or two columns alike, so no name is cut. A building's subtitle is its code and how many floors it has, or the floor that is open.
- **Open state** (`viewer/src/ui/card/Status.tsx`) is the first line under the actions: green while open, amber with the minutes left in the last hour, a red band when closed, always in words too. On the red or amber fill the disc is card-coloured, and the red word takes the icon's darker red. A tap opens the week, with where the hours come from and how old they are.
- **Lines** of a building: How busy, What's inside, Classes, Accessibility, Notes ("None yet", or the newest), then More with the address, its past and the findings, and the sources last ("40 sources, 16 are guesses"). A room, a shop, a car park and a locker bank have the same, with their own facts first: what it is and how many it seats, the price, how full it gets. How busy has the day on its closed line, a small gray bar an hour with now lit in its level's colour, and the answer dashed beside them ("Busy now"); open, the same bars as the How busy? panel, striped as they are guessed, and under them the picked time's level and its odds in a dashed pill, with the same date field and button beside it. The classes guessed to be in a building have their count dashed on the closed line; open, each class is one row: its time, then its odds of being here, underlined with dashes. Only a library's study space and a bookable room's booking section start open.
- **Classroom sections** put what is there (check) before what is not certain (question mark) and what is not (cross, gray), two to a row, in the list's own words.
- **Findings** (what public records say of a place) follow a card's own sections, under at most five headings, folded: Rooms and classes, People and research, Access and safety, Past and planned, Energy and nature. A row is a quiet label over a semibold value, dashed where it is a guess, then a Signal token where it is one and its date; how a guess was worked out waits under Sources. Figures of one kind are one table or a set of bars under one heading, tinted with the accent; a Signal tag, date or note they share is said once, on that heading, while each guessed figure keeps its own dashes. A tap on a tag says what it means. A figure alone reads name, number, date, chart, note. A figure over time is a small line chart, cut where the source skips a year, with the same said in words under it. Several lines are told apart by accent, gray, dashes and dots, with a key where they have names. Campus in numbers uses the same headings for the whole campus, then one fold per faculty.
- **New hours:** one small gray Token at the end of a building's or food outlet's open line, for 30 days after a refetch found its regular hours changed. A tap opens a popover: per run of days, Now (semibold) over Before (secondary). Nothing pops up by itself, and the card carries no other text about it.

### Weather pill
A white pill beside the map controls on a desktop. During an official warning or bad air it takes the warning's yellow, orange or red tint, a triangle and its name in two or three words, and opens a small popover: name, until when, one short text, the source. That is the only time a phone shows it on the map, without the degrees. No other chip or panel is about warnings.

### Floor Switcher (signature)
A vertical ToggleButtonGroup in a white elevated card at the right edge, top floor first, labels are the floor levels. The selected floor is a neutral gray fill and scrolls into view. It drives the cutaway floor plans. On a phone it is not there in a route's Follow and Walk views, which change floors by themselves; Map has it.

### Route Panel
With a fresh, sure fix on campus (`viewer/src/route/start/fresh.ts`), Directions starts the route from there at once. Otherwise the panel, titled with the destination, leads with “Use my location” in orange, then a search field and four or five starts with no heading: places used lately, then the nearest train station, bus stop and buildings. “From …” on the route card opens the same panel to change the start, stops kept; with a fix it offers nearby rooms as more precise starts. Add stop uses the same search and excludes existing stops; with nothing typed it shows Nearest's tiles under “On the way”, coffee picked, and up to three places with what each adds at the row's end (“+2 min”, “Same time”).

- **One card at a time.** The plan (how long, which way, go) shows until Show me the way is pressed, then the walk (what to do next). GPS alone never swaps them. A new destination or stop starts with its plan; the walk goes on when the way is found again. The walk's X, Back and Escape go back to the plan; the plan's X ends the route. Say each fact once.
- **Plan** starts with the start and the leave time in one line, each changed by a tap. Then the walking time, large, with distance and arrival beside it. Warnings (card access, emergency exits, barriers, closed hours) stand under it in a tinted band, and stay in view when the sheet is folded. Then a strip shows the way in proportion, inside and outside in two tints with stairs and elevators marked, the metres outside written on it where they are one stretch with room for them. The line below says only what the strip cannot: inside or outside all the way, else the metres outside where the strip does not say them, the floors by stairs with up or down, an elevator. The buildings passed are in the steps. What a walker must know before trusting the route (a guessed door, a room with no mapped way, rough ground on a step-free route) shows below that and is never folded.
- **Show me the way** is the plan's one orange button, with Add stop as an icon beside it. It follows the walker where GPS has them on the route, else it plays the way. The rest of the plan is at most three closed folds of one line: Steps, then Stops or Other routes, then Route options. On phones the sheet opens down to Steps, and a swipe down keeps the time, the distance and the warnings.
- **Walk** leads with the next step: its icon, its words (short for stairs and elevators), the metres to it and where the walker is. A preview has the minutes left at the line's end, then Play / Pause / Replay, the distance slider and the speed. By GPS, the minutes and metres left, the arrival and “Avoid the way ahead” follow instead, in the folded sheet too. The plan's warnings stand under them, as a way round found on the walk may bring new ones. Then Map / Follow / Walk, one speaker icon, crossed out until pressed, that reads the steps aloud, and a More menu for the rest: Avoid the way ahead (in a preview), Play the way ahead (by GPS), Add stop, Share link, Report a problem.
- **Views.** On the 2D map every building on the way is open at the floor the route uses, the walker's own picked in the floor switcher and changing floor with them; Follow stays flat there, and is where Show me the way starts. Walk shows the rooms as Explore draws them.
- **Steps** say the way in words, an icon each; closed, the plan shows the first in short words with how many follow ("Stairs down to floor 01, then 2 more"), or only how many there are where that does not fit one line. They name doors with the side of the building they are on, metres outside, stairs and elevators with their floors, the way through a joined building, the arrival. One line per thing a walker notices, and nothing the plans do not show. Under them stand the facts about the way (outdoor steps, crossings, cover, closed buildings it goes round) with their source and its date. A tap moves the walk there; the current step is filled in the accent tint.
- **Stops and alternatives.** Offer shortest or manual order for several stops. What an alternative adds stands large at its row's end, as in Add stop.
- **Route options** says when closed only what is not as usual: the preference, the pace, the buildings gone round. One row per option, name at the start and control at the end. The preference list says what each choice does: Best, Fastest, Indoors, Fewer stairs, Accessible, Outdoors, No elevators, Stroller or cart, Public ways, and Custom once a slider is moved. The sliders always show, set as the preference sets them, so a preference explains itself: the three most used, then two closed folds, Doors and rooms, and Roads and paths, which name the sliders moved in them. A slider for a thing with an opposite (outside or inside, stairs or elevators) starts in the middle and fills from there either way; one with none starts at the left. Best is where they start, but for the weather's lean inside, which the line under that slider explains. Under each, words say what its ends do; beside its name, what it does now. At the foot of the options, always in view, the route's time and length and how they differ from Best's (“1 min longer than Best, 210 m more outside”). Go round a building has a toggle for each building on the way that is no stop. While the route is found again the plan stays as it was, so the sheet does not move under the finger.

### Meet in the Middle
Opened from More, or by a friend's link. It asks one thing, Share my location, over the whole screen on phones and in a 26rem dialog on desktop: a small map of three ways to one pin in the map's own signs, an optional name, the orange button, and three short lines: who sees it, for how long, and that from off campus only being away is told. A friend's link names who asks. A place can be picked by hand instead.

- **The card**: the title is the answer ("Meet at Cinnzeo"), then its open state and when all are there, then a row per person with their minutes ("There" on arrival), "You" in semibold, and under a name only what is not normal (last seen, not on campus yet). Send link is orange while the user is alone, then Directions is. Stop sharing stands under them. What to meet at and the other places wait below. A swipe does not close it.
- **People** are told apart by name first, then by colour (`viewer/src/route/meet/live.ts` colour): route orange, teal, purple, magenta, then darker ones, never walker blue. The same disc, with the first letter of the name or a number, stands on the question, in the rows and on the map, where the name is beside it. Who was not heard of for a minute turns grey. The user is their own blue dot.
- **Their ways** are lines in those colours in a white edge, each next person's wider and under the last, so a stretch walked together shows every colour. The place has the orange pin. On a route there the ways go and the people stay.
- **The chip** under the search says Sharing your location while anything covers the card, and turns orange with the new place when the one the user walks to has changed.

### Small cards
- **Offline:** a low card under the search with a crossed-out signal, "Offline" and what still works. Settings has one bar of what is saved of the whole campus, a line that says what saves a building, and a button for the rest.
- **Install:** the app's icon beside "Use this map like an app", then the buttons to tap.
- **Notices:** a row each, or "None found. Something may still be closed." Under them the areas closed for construction and, last, a link to the emergency alerts.
- **Notes:** a row each, then the buttons to tap to leave one.
- **OpenStreetMap:** a row has the icon the map gives that thing, or a gray one (`viewer/src/osm/look.ts`), its name, and only what tells it from the rows beside it. All tags are on its own card.

### Explore 3D

The Explore 3D pill sits above the main campus controls when browsing without a selection, route or drone. Start at eye level and keep the centre clear. Back to map (with a back arrow) and Teleport sit at top left, help and Hide controls at top right. Every button over the scene is a pill. Back to map returns to the previous camera and selection.

- **Movement** uses click or tap to move, drag to look and scroll to zoom. Offer a large primary Enter button for a building ahead: secondary buttons are see-through and vanish over the scene. Desktop adds WASD and Shift to run, drawn behind the question mark button. Touch adds a left thumbstick: a raised knob on a see-through dish, in the accent while held, with an arc on the rim the way pushed that closes into a ring on a run.
- **Teleport** searches main campus buildings, rooms and places. Its rows are search's, a room's floor first and no distances; its shortcuts are search's icon grid. Use a single mapped floor at a time.
- **Where-am-I card** (indoors, top left) names the building, with its code on the building's accent (`indoor/surfaces/palette.ts`, shared with the signs), then the space walked in, in bold, and what it is by. Floor, Nearest and Outside sit below and stay put when the words change. The building faced shares the line of what the space is by, cut short instead of wrapped, so the card keeps its size. A screen reader hears the space only where the walker stops.
- **Arrival** names a building and floor just come to, in a card at the top (over the middle on a narrow screen) that fades after 3 s and moves nothing. It does not repeat within 30 s.
- **Nearest** is one short list: stairs, elevator, washroom, exit, each with its metres, under Discs in the hues of the route's steps, washrooms purple. A pick lands facing it.
- **North-up map** follows the player at bottom left (12 × 9.5rem) or bottom right on touch and narrow screens (7.75 × 6.5rem). A walker-blue arrow and viewing cone show where the camera faces. The ground has the main map's colours, and buildings are gray under white pill tags like the map's. In the dark theme one tint (`NIGHT` in `viewer/src/explore/minimap.ts`) darkens the ground under the tags, outdoors and in; the walker keeps its white edge and its cone glows. Indoors the small one carries the building's own tag in its accent and dark tags at the edges that point to the buildings around. Both sizes zoom (scroll, + and −; on touch only the large one, by pinch too), and the large one drags. Expand to pick a path, building, room or hallway: what is under the pointer fills orange and is named under the map, and a building's tag picks it too. Indoors, let users switch between floor and campus. The floor map uses the plan's fills by kind on grey wall mass, blue for the current space, and 14 to 16 px tiles for stairs, elevators, washrooms and exits. A room number shows only where it fits in its room; shaft numbers never show, corridor numbers only on the large map.
- **Photo-inspired scenes** in Teleport open the Library, Mac Hall and Taylor Institute. Label each as an interpretation and offer Floor plan and Outside. The Engineering shortcut is no scene: it lands in ENG 122 on floor 01. Hide the minimap in these scenes because they have no mapped coordinates.

### Loading Screen
Plain HTML and CSS in `viewer/index.html`, painted with the page before any script is in (owner's choice, 2026-12-26): the campus as the map starts, a picture, behind a 45% black scrim; the search bar with its topics on top; and in the middle the pin of the app's icon, hopping, over one random tip. The student-project disclaimer is at the bottom. A link to a camera view, Explore or a past year, and a campus or the flat map left open last time, get a plain backdrop instead of the picture.
- **Progress is the pin:** a white ghost that fills with its colours from the bottom, full when the map is ready. No bar, no spinner, no white card.
- **The picture is blurred and half gray** until the live map takes its place: sharp, it passed for a finished map that would not answer.
- **The search works at once:** what is typed or tapped there waits for the app.
- **Two copies to keep alike:** the search bar here is drawn by hand after `viewer/src/ui/search/`, and the overlay's takes its place unseen, with the text, the focus and the last tap (`viewer/src/first/boot.ts`). The pictures are taken by `viewer/scripts/first-view.ts`: run it again when the first view of the map changes.
- **It lifts** once the main campus's ground and buildings are drawn, on white buildings at every graphics level: the map fades in over the picture, the scrim out, and the pin drops onto the map, 500 ms. The menus, the floors, the rest of the map and the textured buildings follow, the last behind the status card ("Loading 3D buildings…"). A link to a building, place or route keeps the screen until that is open (20 s at most), one to a camera view until all is in.

### Map Layer
- **Building tags** use a bold code in a 1.5rem pill with a fine outline and low shadow. Hover lifts the tag and fills it orange. Within 400 m the full name follows in secondary text up to 12rem. Provisional buildings stay selectable with muted fills.
- **Overlap** favours the selected pin, then building codes, places and room numbers. Show bench tags only at close range and hide them when looking inside a building.
- **POI tags** open place details. Stops, stations and lots have an 18px icon disc. Stop route numbers use small blue pill badges at `--font-size-xs` bold.
- **Room numbers:** flat chip, no shadow, 90% card background, inner radius, semibold 12px. Hover turns the text `--color-text-accent`. Shafts (numbers in U or V) show theirs only when picked.
- **Signs** stand in for the numbers of stairs, elevators and washrooms and mark the ways out: a 20px tile in the sign's own colour with a white glyph, the number beside it once picked. Colours and glyphs are in `viewer/src/campus/plan/key.ts`, shared with Explore's floor map.
- **Open building:** one look, whether its label or a floor is picked: the building's own outside walls, cut open 1.2 m over the topmost floor shown at each spot (`viewer/src/campus/plan/cut.ts`), with the furnished plan inside. Slate wall tops, near-black along the outer wall, over plaster wall faces with a soft shade at their feet; cream slabs in corridors and halls, carpet squares in the rooms in a pale tint of the building's accent, and the plan's orange, red and blue tiles for stairs, elevators and washrooms (`cutaway.ts`, `floorLook.ts` beside it). Picking a floor takes off those above it and dims those below. The materials are illustrative. The "Outer walls" setting takes the outside away.
- **Picked room pin:** route orange (`--color-accent`) pill, 1.75rem tall, `--color-on-accent` text, high shadow, with a 6px downward pointer whose tip sits on the room. Offsets use the CSS `translate` property because CSS2DRenderer owns `transform`.
- **Touch:** on coarse pointers a transparent `::after` grows each tag's hit area to 44px without growing the chip.
- **Route line:** route orange, 5 px, drawn over walls in map view.
- **Walking loop:** a named loop picked in search: the route line in a white casing (9 px), so it does not read as directions, with the orange pin on it at its point nearest the middle of campus. Drawn only while its card is open.
- **Closed area:** what the university lists as closed for construction: a 3 px red outline with thin red diagonals inside, on the ground (buildings hide it), and a red "Closed area" tag. With Scenery on it is a general building site: dirt inside a plain metal fence with a gate, trailers, bins and machines by the gate, a concrete frame and one yellow crane where there is room. The pieces carry no names or logos, and the card says they are typical, not seen. Picked, its outline is the walking loop's. A route that must cross one says so on the warning colour.
- **Walker (route preview):** a card-white puck with a soft, unoffset shadow, holding a solid walker-blue Lucide navigation-2 arrow that points along the route; fixed screen size, drawn over the route. The reverse of the GPS dot (blue disc in a white ring), so a preview never reads as "you".
- **You are here (GPS):** the walker dot at the GPS fix on the ground, over a walker-blue disc at 15% opacity sized to twice the fix accuracy (the radius that holds the user about 95% of the time). Indoors, once the door walked in by or an "I'm here" tap gives a start, the dot is at the dead-reckoned spot on the corridor and the disc is that spot's own error. After an "I'm here" tap outdoors the dot stays at that place, its disc growing with each step, until GPS is surer or clearly elsewhere. Hidden off main campus.
- **I'm here** uses a MapPinCheck icon button for rooms and places with an exact spot. It sets the position and floor when known. The dot and tracked floor confirm the change.
- **Layers:** a ghost icon button (Lucide Layers; gray filled while a mode is on) in the same card as Locate me. It opens one panel for how the map looks: Normal and the modes of campus life as tiles in four columns, a coloured Disc over a name that says by itself what is coloured, one on at a time, the current one gray filled with an outline; "Buildings and land", a closed line with six more, open by itself while one of them is on; then a switch a line, with a description only where something has to be known first: Past years, Traffic counts, My location while it is on (off is all it does) and, on touch screens, Turn with my phone; last, a quiet line with the weather (phones) and Hide controls. Picking a mode or a switch closes it, as it covers the legend. A legend's title is the mode's name on one line, with an X back to the normal map; what else has to be said is one small line under it, and its rows stand in two columns where they fit. It takes the weather's place beside the controls, or the left corner on a phone, and hides while a phone's sheet is open. Zones are flat colours on the buildings and 21 m of ground around them, with a darker edge; gray always means not known or none listed. Parking colours the lots and leaves the buildings plain gray; a lot with no outline gets a round marker. Indoor links colours only the buildings joined indoors, one colour a group; the rest keep their own look, and the ways between them are white lines in a dark casing. Its legend has no rows. How busy colours the buildings green, amber and red, and draws the halls as lines in the same colours in a white casing, one of three widths by how many walk there; an opened floor has its own halls drawn on it, and a route hides them. Its legend names the time shown on a button that opens the How busy? panel, and ends in a dashed pill, as the whole mode is a guess; a tap on it says what the lines are. The colours are data colours (`campus/modes/mapModes.ts`), not theme tokens.
- **2D or 3D:** a ghost button left of Layers, in the same card, on phones and wide screens. It shows in semibold what a tap switches to ("3D" on the flat map). It goes at eye level on a route and in the drone, where there is no map to tilt; nothing else in the card moves then. On screens under 360 px a mode's legend sits over the row, as beside it there is no room.
- **Compass:** shows only while the map is turned away from north or turns with the phone, as a card of its own, over the others on a wide screen and left of them on a phone, so nothing moves when it comes or goes. A tap goes back to north up.
- **Past year:** the Past years switch of the Layers panel starts at 1960. While a past year shows, a medium-elevation card under the search field names it, has the slider that changes it (up to last year, so the map stays in view while it moves) with a play button before it, and offers Back to today. Over the slider stands a bar for each year, as high as many buildings were completed in it. Under it are three counts, which are the map's key too: standing, not yet, undated. Its figures and what is not shown as it was are in More. What was not there yet is flat on the ground, its footprint in orange with its code and the year it came, never a see-through building: that reads as a building. A building completed in the year shown has its code tag in the accent colour. A building with no known year keeps its place with a dashed tag and, where the tag shows its name, "year not known". While the years play, buildings go up in several places at once: bare earth and a white fence, a grey frame floor by floor, the real walls following from the ground, a yellow crane that is thicker the farther the map is seen from. A building just finished has its code tag in the accent colour for about 2 seconds; the card alone names it. Pausing, dragging the slider, opening a building or leaving clears every site. With reduced motion there are none, and buildings appear in their year.
- **Locate me:** a ghost icon button (Lucide Locate, LocateFixed while on) on a white medium-elevation card at the bottom right; on phones above the sheet. Once the map is centred on you, a second tap turns it with the phone (Lucide Compass, gray filled) and a third goes back to north up. Its message ("You're not on campus.", blocked, unavailable) sits above it on a low card, and indoors so does the tracked floor ("ENG · Floor 2", "Floor 2?" or "Floor 2 or 3" when unsure, "Floor unknown"); the dot then sits on that floor, which the map shows.

### Plain pages
The pages for search engines (`viewer/src/pages/`) use the campus theme's colours, Figtree in two weights, one card on the body gray, the topic pills and the topic's Disc by the title. Each opens with the answer as up to four tiles (`glance` in `page.ts`: a short fact in big type, what it is under it), not a paragraph. On a phone all five topics show as one row of tabs. What most people want stays open, and long lists fold by building, floor or month (`fold` in `page.ts`). A title has at most 60 characters and a description 155, so a search result shows them whole. Every link has the link colour.

## Do's and Don'ts

### Do:
- **Do** group related controls on elevated cards and keep the view ahead clear.
- **Do** give each panel one clear primary action in route orange.
- **Do** switch controls to size "lg" on touch or 640 px and under, with 8 px between them on touch, for 44 px targets.
- **Do** put details in a scrim-less BottomSheet that opens low on phones and a 25rem card on desktop.
- **Do** report covered screen edges so the camera centres the map in the visible area.
- **Do** use Lucide line icons at 18 px.
- **Do** draw a time, a share or a trend, with two or three words beside it (the Show It Rule).

### Don't:
- **Don't** add a fixed side panel or a control column; it hides the map.
- **Don't** colour the map floor switcher or segmented control selections orange.
- **Don't** use walker blue on any control.
- **Don't** give map tags their own font, size or ink; they use the overlay's type tokens.
- **Don't** add borders to surfaces that elevation already separates.
- **Don't** add to what a card shows at first look. A new fact is one more line with its answer at the end, or goes in More; it never gets a box, a sentence or a picture of its own above the lines (the First Look Rule).
- **Don't** invent a look for one screen: no coloured tiles, big figures, rings, or drawings of things. A list is rows with icons, a card is lines.
- **Don't** write a sentence that says its title, its picture or the row above it again.
- **Don't** leave a number bare: say what it counts beside it ("0% full", "90% likely", "8 events"). Alone, people read a calendar with an 8 as a date.
- **Don't** give two things on one screen the same icon, or an icon that already means something else (`viewer/src/ui/search/topics.test.ts` checks the topics).
