---
name: Campus Finder
description: A Google-Maps-style indoor map of the University of Calgary main campus, with Astryx controls floating over a 3D map.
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
  tag-ink: "#1d232a"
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
    fontFamily: "system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  inner: "0.375rem"
  element: "0.625rem"
  container: "0.75rem"
  full: "9999px"
  tag: "3px"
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
    backgroundColor: "{colors.tag-ink}"
    textColor: "{colors.card-white}"
    typography: "{typography.map-tag}"
    rounded: "{rounded.tag}"
    padding: "1px 5px"
  minimap:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.container}"
    size: "180px"
---

# Design System: Campus Finder

## Overview

**Creative North Star: "The Map Owns the Screen"**

The 3D campus is the product; every control is a white Astryx surface floating over it on soft elevation, the way Google Maps works. One search bar sits at the top, one context surface (a card on desktop, a bottom sheet on phones) holds whatever is picked, the floor switcher hangs on the right edge, and everything else waits in Settings.

The system is the Astryx neutral theme with one change: the accent is the route orange that also draws the route line on the map, so a primary button and the path it starts share a colour. The overlay is light mode only. Density follows the input: touch and narrow screens get large (44 px) controls and a 1rem body; mouse screens get medium controls and a 0.875rem body.

**Key Characteristics:**
- White elevated surfaces over a full-bleed map; no chrome column.
- One accent (route orange) for the route and primary actions only.
- Lucide line icons at 18 px (16 px inside text buttons).
- Map tags are a separate layer with their own system-ui type, not overlay type.
- The camera recentres the map in the area the overlay leaves uncovered.

## Colors

Neutral white-and-gray surfaces with one warm accent and one blue position mark.

### Primary
- **Route Orange** (route-orange): the drawn route line, the primary button, the play button, slider thumb and fill, focus outline, and the destination pin tag. Muted tint (route-orange-muted) and darker text tint (route-orange-text) come from the theme ramp.

### Secondary
- **Walker Blue** (walker-blue): only the route walker dot (white-ringed, fixed about 20 px on screen) and its minimap arrow. It means "you / the walker", never an action.

### Neutral
- **Card White** (card-white): every overlay surface: search bar, details card, sheet, floor switcher, minimap, dialog.
- **Body Gray** (body-gray): segmented-control track and muted fills.
- **Selected Gray** (selected-gray): the selected floor in the switcher.
- **Ink** (ink) and **Ink Secondary** (ink-secondary): titles and body; subtitles, distances, hints.
- **Hairline** (hairline): Astryx's 8% black border on inputs and dividers.
- **Tag Ink** (tag-ink): map tag backgrounds at 80% alpha and room tag text.

### Named Rules
**The One Accent Rule.** Route orange marks the route and the one primary action in view. Selection states stay neutral gray, not orange.

**The Blue Is Position Rule.** Walker blue is reserved for the walker's position; no control uses it.

## Typography

**Body Font:** Figtree (with -apple-system, Segoe UI, Roboto fallbacks), from the Astryx neutral theme.
**Map Tag Font:** system-ui, sans-serif.

**Character:** Figtree carries every overlay word in a quiet, rounded sans; map tags stay in the OS face so they read as part of the map, not the UI.

### Hierarchy
- **Headline** (600, 1.25rem): panel titles, a room or building name (Heading level 2).
- **Title** (700, 1.0625rem): Settings section names (Heading level 3), each above a divider.
- **Body Large** (600, 1.0625rem, tabular numbers): the route summary, "N min walk · N m".
- **Body** (400, 0.875rem; 1rem on coarse pointers under 1024 px): labels, list items, subtitles in Ink Secondary.
- **Supporting** (400, 0.75rem): gesture and keyboard hints under a control.
- **Map tag** (600, 11px on a 13px system-ui layer): building tags; room numbers are a smaller, lighter white chip.

### Named Rules
**The Two Type Worlds Rule.** Overlay text uses the theme's type tokens; map tags use system-ui. Never mix them.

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
- **Low** (`--shadow-low`): the loading and error status card.

### Named Rules
**The Float Rule.** A control over the map is a white surface with medium shadow, never an outlined or translucent panel.

## Shapes

Gently rounded throughout: containers 0.75rem, controls 0.625rem, slider thumb fully round. Map tags are small 3 px chips so they stay distinct from the UI's softer corners.

## Components

### Buttons
- **Shape:** gently curved (element radius).
- **Primary:** route orange fill, white text or icon, Lucide icon at 16-18 px. Used once per panel (Directions, Play/Pause).
- **Ghost icon buttons:** Settings (inside the search bar), Back, Close; no fill at rest.
- **Size:** "lg" on touch or narrow screens, "md" otherwise.

### Search Bar
White elevated card holding a search TextInput (search icon, clear button) and a ghost Settings icon button. Results drop into the same card as a compact list, max 22rem (30dvh on phones), with Building2 or DoorOpen icons and a secondary description line.

### Cards / Containers
- **Corner Style:** container radius.
- **Background:** card white.
- **Shadow Strategy:** medium elevation (see Elevation).
- **Internal Padding:** 1rem.
- **Header:** headline title, secondary subtitle, ghost Close (or Back) at the right.

### Floor Switcher (signature)
A vertical ToggleButtonGroup in a white elevated card at the right edge, top floor first, labels are the floor levels. The selected floor is a neutral gray fill and scrolls into view. It drives the cutaway floor plans.

### Route Panel
Route summary in Body Large, a playback row (primary Play, fill slider, ghost speed "1×"), a secondary progress line, and a full-width Map / Follow / Walk segmented control with a supporting hint under it.

### Map Layer
- **Tags:** dark ink chips at 80% alpha, white 11px semibold; variants tint the chip (stop, station, lot, off-campus). The destination pin is route orange.
- **Route line:** route orange, 5 px, drawn over walls in map view.
- **Walker:** walker-blue dot with a white ring and soft shadow, fixed screen size, drawn over the route.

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
- **Don't** set map tags in the overlay's Figtree, or overlay text in system-ui.
- **Don't** add borders to surfaces that elevation already separates.
