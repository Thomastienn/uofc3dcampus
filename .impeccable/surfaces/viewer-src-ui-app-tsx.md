---
version: 1
slug: "viewer-src-ui-app-tsx"
primary_target: "viewer/src/ui/App.tsx"
related_targets: []
---

# Campus map overlay (viewer)

Scope: every on-screen control over the 3D campus map in `viewer/` (search, place details, directions, route playback, floor switcher, settings). Mode: Operate.

Audience and job: phone users on main campus finding a room and walking there (GPS planned); desktop for exploring and dev checks. Constraint: the map must stay visible; the old 240 px control panel covered it on phones.

Direction: user-pinned canon, "like Google Maps but specialised to the campus". Executed straight, at Google Maps craft level, in Astryx (neutral theme).

## Direction contract

THESIS: The map owns the screen; one search bar and one context sheet float over it, the way Google Maps works. Refuses the old dashboard column of every control at once.

OWN-WORLD: Astryx neutral surfaces with elevation over the map, route orange (#c2410c, the drawn route line) as the one accent for route and primary actions, lucide line icons, the Astryx neutral theme's own type (the overlay inherits it; map tags keep system-ui). No borders where elevation separates.

STORY: The visitor searches a room, sees where it is, taps Directions, picks a start, and plays or follows the route. Layers and tuning live in Settings.

FIRST VIEWPORT: Phone: full-bleed map; floating search pill at top with a settings button inside it; nothing else until something is picked. A picked place or route opens a non-modal bottom sheet (peek, half). A picked building shows a vertical floor switcher at the right edge. Desktop: same pill and a 400 px floating card at the top left holding the sheet's content; floor switcher at the right.

FORM: Google Maps canon (user-pinned, standing exit). Signature move: the indoor floor switcher stacked on the map's right edge, driving the cutaway floor plans. seed: none (user-pinned direction, no roll; the user's pin: "it will be like google map but specialize to the campus")

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
