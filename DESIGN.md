---
name: Campus Finder
description: A picture of the University of Calgary main campus built from public sources, read on a 3D indoor map with Astryx controls floating over it.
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
    padding: "{spacing.1}"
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

The 3D campus is the product; every control is a white Astryx surface floating over it on soft elevation, the way Google Maps works. One search bar sits at the top, one context surface (a card on desktop, a bottom sheet on phones) holds whatever is picked, the floor switcher hangs on the right edge, the map controls (map mode, compass, 2D / 3D, locate me) share one card at the bottom right, and everything else waits in Settings.

The system is the Astryx neutral theme with one change: the accent is the route orange that also draws the route line on the map, so a primary button and the path it starts share a colour. The overlay follows the scene's clock on High (life/light/daylight.ts): light by day, the theme's dark mode once the sun is 3 degrees under, and a hint of the season (winter cool, spring green, fall warm) in the gray fills only; cards stay white (dark at night) and route orange stays. Below High the scene keeps noon and the overlay stays light and neutral. Density follows the input: touch and narrow screens get large (44 px) controls and a 1rem body; mouse screens get medium controls and a 0.875rem body.

**Key Characteristics:**
- White elevated surfaces over a full-bleed map; no chrome column.
- One accent (route orange) for the route and primary actions only.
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
**The One Accent Rule.** Route orange marks the route and the one primary action in view. Selection states stay neutral gray, not orange. One exception: the bars of the How busy? day chart (see Search Bar).

**The Blue Is Position Rule.** Walker blue is reserved for the walker's position; no control uses it.

## Typography

**Body Font:** Figtree (with -apple-system, Segoe UI, Roboto fallbacks), from the Astryx neutral theme.

**Character:** Figtree carries every word, overlay and map tags alike, in a quiet, rounded sans.

### Hierarchy
- **Headline** (600, 1.25rem): panel titles, a room or building name (Heading level 2).
- **Title** (700, 1.0625rem): Settings section names (Heading level 3), each above a divider.
- **Body Large** (600, 1.0625rem, tabular numbers): the route summary, "N min walk · N m".
- **Body** (400, 0.875rem; 1rem on coarse pointers under 1024 px): labels, list items, subtitles in Ink Secondary.
- **Supporting** (400, 0.75rem): gesture and keyboard hints under a control.
- **Map tag** (700, 12px `--font-size-sm`): building codes; the full building name beside it is 500 in Ink Secondary. Room numbers and POI names are 600; stop route numbers are 700 at `--font-size-xs`.

### Named Rules
**The One Type World Rule.** Map tags and panels share the theme's type tokens (`--font-family-body`, `--font-size-sm`, `--color-text-primary`); no layer brings its own font.

**The Tabular Distance Rule.** Any changing number (metres, minutes, node counts) uses tabular figures.

## Layout

Everything is absolutely placed over the full-bleed canvas; the overlay layer ignores the pointer except where it draws.

- **Desktop (over 640 px):** a 25rem column at the top-left, inset 0.75rem (spacing 3): search bar, optional status card, then the details card (max height to the viewport). Floor switcher centred vertically on the right edge, max 50dvh. Minimap 180 px square at the top-right. Settings opens in a 420 px Dialog.
- **Phone (640 px and under):** search spans the top, inset 0.5rem. Details live in a non-modal BottomSheet (no scrim, hug height, 9.5rem peek). Floor switcher sits on the right between search and sheet. Minimap drops to 120 px under the search and hides in map view. Settings opens in a tall BottomSheet.
- **Rhythm:** Astryx 0.25rem steps. Stacks use gaps of 0.5rem (lists, rows), 0.75rem (route and directions panels), 1rem (place panel, settings), 1.25rem between settings sections. Card and sheet padding 1rem.
- **Map centring:** the overlay reports the edges it covers (sheet height on phones, card right edge plus 16 px on desktop), and the camera centres in the rest.

## Elevation & Depth

Depth comes from Astryx's layered shadows; surfaces have no borders against the map. Search, details card, floor switcher and minimap all use medium elevation; transient status uses low.

### Shadow Vocabulary
- **Medium** (`--shadow-med`): every persistent floating surface.
- **Low** (`--shadow-low`): the floor-render and error status card; a free start hour in the Book section, so it reads as a button.
- **High** (`--shadow-high`): a hovered building tag and the picked room pin. Building and POI tags rest on medium; room tags are flat.

### Named Rules
**The Float Rule.** A control over the map is a white surface with medium shadow, never an outlined or translucent panel.

## Shapes

Gently rounded throughout: containers 0.75rem, controls 0.625rem, slider thumb fully round. Building, POI and pin tags are full pills; room numbers use the inner radius (0.375rem).

## Components

### Buttons
- **Shape:** gently curved (element radius).
- **Primary:** route orange fill, white text or icon, Lucide icon at 16-18 px. Used once per panel (Directions, Play/Pause).
- **Ghost icon buttons:** Settings (inside the search bar), Back, Close; no fill at rest.
- **Size:** "lg" on touch or narrow screens, "md" otherwise.

### Search Bar
White elevated card holding a search TextInput (search icon, clear button) and a ghost Settings icon button. Results drop into the same card as a compact list, max 22rem (30dvh on phones), with Building2 or DoorOpen icons and a secondary description line. Courses list in the same list by code only (GraduationCap for a subject, BookOpen for a course), above places when the query names a course, and open a card with no Directions: units and components, the description cut to 3 lines behind "Show more", the calendar's prerequisites, antirequisites and notes as labelled blocks with one row per clause and each listed course a small Token that opens its card. The label says how clauses combine ("· all 3 needed" numbers the rows; "· any one"); a mix keeps the calendar's "and"/"or" in secondary text. A course the calendar no longer lists stays plain text with "(no longer offered)"; an antirequisite's "Credit for … will not be allowed" shows only the other courses), then a Schedule with a term segmented control and a compact list per kind (lectures, tutorials) of section, times and a status dot (Open, Wait list, Closed). The list of every subject ("courses") starts with a row that picks nothing (Gauge): the classes scheduled on main campus now, the most today, and the schedule date. While the field is empty and focused, a row of secondary Buttons (Food, Washrooms, Parking, Courses; 16 px icons) under it runs those searches; the row wraps, so every label stays whole at any width. The first chip, Nearest (Lucide footprints), runs no search: it opens the Nearest panel in the context surface. Its header says where it measures from ("From your location", "From ENA 201", "From Engineering Block A, by its nearest way in"); a toggle group picks the kind (Washroom, All-gender washroom, Water, Food, Coffee, Study spot, Microwave, ATM, Shop, Fitness, Services; wrapped on the desktop card, one sideways-scrolled row on phones); a compact list holds the three with the least walk, each ending in "N min walk", and a tap routes there. Under it a supporting line names the route options used and says opening hours are not known, with a "Change start" button. With no fix, picked place or building, the panel asks "Where are you?" with a search field instead. The second chip, How busy? (Gauge), also runs no search: it opens the day chart in the context surface. The header says it in words ("Busy now", "Busiest at 11:30") over the day shown; a bar per half hour from 8:00 to 22:00 carries the number of students over the picked one, and one slider over the bars takes a tap, a drag and the arrow keys; a key row names the three levels with an "Estimated" Token; then the three biggest classes on at that time, each opening its course card; and a closed "About these numbers" says what is left out. The bars are tints of route orange, darker for busier: the one chart in the app, and an exception to the One Accent Rule.

### Cards / Containers
- **Corner Style:** container radius.
- **Background:** card white.
- **Shadow Strategy:** medium elevation (see Elevation).
- **Internal Padding:** 1rem.
- **Header:** headline title, secondary subtitle, ghost Close (or Back) at the right.
- **New hours:** one small gray Token at the end of a building's or food outlet's open line, for 30 days after a refetch found its regular hours changed. A tap opens a popover: per run of days, Now (semibold) over Before (secondary). Nothing pops up by itself, and the card carries no other text about it.

### Floor Switcher (signature)
A vertical ToggleButtonGroup in a white elevated card at the right edge, top floor first, labels are the floor levels. The selected floor is a neutral gray fill and scrolls into view. It drives the cutaway floor plans.

### Route Panel
Four zones, top to bottom, so a glance finds the one thing to do. 1) Summary in Body Large ("N min walk · N m") with secondary lines for the buildings passed and what it walks ("370 m outside · 2 floors by stairs"); on desktop a ghost chevron folds the card to that summary. 2) A primary "Preview route" button (Lucide play) filling the row beside the add-stop icon; the first tap plays the route and the button becomes the player: primary Play/Pause, fill slider, ghost speed "1×", a secondary progress line, a full-width "Avoid the way ahead" button (Lucide route-off; reroutes around the next 40 m from the walker; never folded away, as it is the way out when the map is wrong), and a full-width Map / Follow / Walk segmented control with icons (map, navigation, footprints) and a supporting hint under it. The player also opens by itself when the walk moves another way (Walk view scroll). While GPS has the walker, the progress line and the avoid button move up into the summary, so a phone's folded sheet still shows them. 3) "Other routes" (secondary label) as a compact list (Lucide thermometer-sun, stairs-arrow-up-right) with their trade-off and a chevron; a tap makes one the route. 4) After a divider, a closed "Route options" collapsible whose trigger shows the current choice ("Best · Normal pace"); inside, the preset segmented control (Best, Indoors, Easy, Step-free) with a supporting line saying what the picked preset does, the Slow / Normal / Fast pace control, then three log-scale sliders (value as the slider's description). On phones the sheet swipes down to its peek, never closed: only the X ends a route.

### Explore 3D

The gamepad action floats above the main campus map controls when no route or drone is active. The map keeps its camera and selection. In Explore, Map and Interiors sit at top left, camera and lighting tools at top right. A circular north-up map, an art hunt readout and a short keyboard guide leave the character and horizon clear. Phones move the map and readout up to make room for a left thumbstick and a right Jump button. A photo-based room opens at eye level with its name, an interpretation label and an Outside action. Exiting restores the original map lighting.

### Loading Card
Hand-made, not Astryx: plain HTML and CSS inline in `viewer/index.html` so it paints with the page, driven by `viewer/src/boot.ts`. Sizes are in px and colours are hex, because the theme variables and the reset arrive later with the overlay chunk. From the first paint a white wash at 60% with a 12 px backdrop blur covers the whole app and takes the pointer. A plain white panel (320 px, 12 px radius, soft shadow) sits centred: a small orange spinner, the label "Loading buildings" with a tabular "N of M" count, a 4 px route-orange progress bar, and one random feature tip from `viewer/src/ui/tips.ts` (no rotation). When every building is in, the label changes to "Adding 3D models". The screen lifts once the models are in, or at most 20 s after the buildings: the blur and wash fade out over 500 ms. Reduced motion drops the spinner and every transition.

### Map Layer
- **Building tags:** white card chip (`--color-background-card`), full pill, 1.5rem tall, medium shadow (high on hover), bold code. Within 400 m of the camera the full name follows in secondary text, medium weight, max 12rem with ellipsis.
- **Not-placed buildings:** muted background, no shadow, 1px dashed `--color-border-emphasized` outline, secondary text. Still pickable, visibly provisional.
- **POI tags** (stop, station, lot): the same chip with an 18px icon disc (Lucide bus, train-front, letter P as white-stroke SVG) on `--color-icon-blue`, `--color-icon-red` or `--color-icon-gray`. Stop route numbers are small `--color-icon-blue` pill badges at `--font-size-xs` bold. POIs pick nothing (default cursor).
- **Room numbers:** flat chip, no shadow, 90% card background so it covers the number printed on the plan, inner radius, semibold 12px. Hover turns the text `--color-text-accent`.
- **Picked room pin:** route orange (`--color-accent`) pill, 1.75rem tall, `--color-on-accent` text, high shadow, with a 6px downward pointer whose tip sits on the room. Offsets use the CSS `translate` property because CSS2DRenderer owns `transform`.
- **Touch:** on coarse pointers a transparent `::after` grows each tag's hit area to 44px without growing the chip.
- **Route line:** route orange, 5 px, drawn over walls in map view.
- **Walker (route preview):** a card-white puck with a soft, unoffset shadow, holding a solid walker-blue Lucide navigation-2 arrow that points along the route; fixed screen size, drawn over the route. The reverse of the GPS dot (blue disc in a white ring), so a preview never reads as "you".
- **You are here (GPS):** the walker dot at the GPS fix on the ground, over a walker-blue disc at 15% opacity sized to twice the fix accuracy (the radius that holds the user about 95% of the time). Indoors, once the door walked in by or an "I'm here" tap gives a start, the dot is at the dead-reckoned spot on the corridor and the disc is that spot's own error. After an "I'm here" tap outdoors the dot stays at that place, its disc growing with each step, until GPS is surer or clearly elsewhere. Hidden off main campus.
- **I'm here:** a default button (Lucide map-pin-check) after Directions and Parking on the card of a room or any place with an exact spot, indoors or out. Not on areas (car parks, stations, sports fields, residences) nor on places known only by their building. It sets the user's position to that place, and the floor when known, for someone already inside or with poor or blocked GPS; the dot and the tracked floor are its feedback.
- **Map mode:** a ghost icon button (Lucide Layers; gray filled while a mode is on) first in the same card as Locate me. It opens a popover of toggle tiles (icon and name, what it shows as the tooltip), one on at a time: Normal across the top, then three columns (two on phones) under "Campus life" and "Buildings and land". A pick closes it, as it covers the legend. The mode's legend takes the weather's place beside the card, and hides while a phone's sheet is open. Zones are flat colours on the buildings and 21 m of ground around them, with a darker edge; gray always means not known or none listed. Parking colours the lots and leaves the buildings plain gray; a lot with no outline gets a round marker. The colours are data colours (`campus/modes/mapModes.ts`), not theme tokens.
- **Locate me:** a ghost icon button (Lucide Locate, LocateFixed while on) on a white medium-elevation card at the bottom right; on phones above the sheet. Its message ("You're not on campus.", blocked, unavailable) sits above it on a low card, and indoors so does the tracked floor ("ENG · Floor 2", "Floor 2?" or "Floor 2 or 3" when unsure, "Floor unknown"); the dot then sits on that floor, which the map shows.

## Do's and Don'ts

### Do:
- **Do** float every control on a white card with medium elevation over the map.
- **Do** keep route orange for the route line and the single primary action in view.
- **Do** switch controls to size "lg" on touch or 640 px and under, for 44 px targets.
- **Do** put details in a scrim-less, hug-height BottomSheet on phones and a 25rem card on desktop.
- **Do** report covered screen edges so the camera centres the map in the visible area.
- **Do** use Lucide line icons at 18 px.

### Don't:
- **Don't** add a fixed side panel or a control column; it hides the map.
- **Don't** use orange for selection states; the floor switcher and segmented control select in neutral.
- **Don't** use walker blue on any control.
- **Don't** give map tags their own font, size or ink; they use the overlay's type tokens.
- **Don't** add borders to surfaces that elevation already separates.
