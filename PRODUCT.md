# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + TypeScript viewer (`viewer/`). three.js renders the 3D campus; the on-screen controls are React 19 with the Astryx design system (`@astryxdesign/core`, neutral theme). React only draws the overlay; the scene code stays plain TypeScript.

## Users

- **Primary:** a person on their phone, on the University of Calgary main campus, trying to find a room and walk to it. GPS positioning is planned, so "where am I, how do I get there" is the core job.
- **Secondary:** the developer on a desktop, exploring buildings in 3D and checking data (dev mode, `?dev`, navigation graph overlay).

## Product Purpose

A Google-Maps-style map specialised to one campus: indoor floor plans, room numbers, and walking routes that go through buildings, across floors, and over bridges and tunnels. Success is finding a room and a route to it in a few taps on a phone without the controls hiding the map.

## Positioning

General map apps stop at the building door. This one knows every floor and room on the main campus and routes indoors between them, with a walk-through playback of the route.

## Operating Context

- Phone in one hand, often walking outdoors; quick glances, thumbs at the bottom of the screen.
- Desktop with mouse and keyboard for exploring, the drone view (keyboard flight) and dev checks.

## Capabilities and Constraints

- Scope: the University of Calgary main campus is the focus. Other UCalgary campuses (Foothills, Spy Hill, Downtown, Rothney Observatory) are covered where it is cheap: their floor plans load, and places and scenery are added only where a source has them.
- Room search across all loaded buildings; building pick by tapping its tag; floor pick per building.
- Routing between two rooms over a navigation graph; route playback with map, follow and walk (first-person) views and a minimap.
- Layer toggles (ground, walls, shells, labels, exteriors, textures), floor spacing, map key, drone view, dev graph overlay.
- Phones are GPU-limited: overlay and texture sizes are already reduced on coarse pointers.
- GPS "you are here" after a tap on Locate me, with walk-in floor tracking: the floor of the entrance the user walks in by, then elevator rides and stair walking from the motion sensors (stairs leave the floor as a guess). Indoors the dot is dead-reckoned from that entrance: steps move it along the corridors of the navigation graph, since indoor fixes are 15 to 40 m off. A user who opens the page already inside has no floor until they tap "I'm here" on the room they stand at. Route-from-my-location is planned, not built.

## Brand Commitments

- Behaves like Google Maps: map first, search on top, details and directions in a sheet, settings out of the way.
- Personal, non-commercial project; data sources are credited where needed.

## Evidence on Hand

Real data only: campus buildings, floor plans, rooms and graphs under `data/`. No user counts, reviews or claims exist; none should be invented.

## Product Principles

1. The map is the product; controls float over it and get out of its way.
2. Search and directions are always one tap away; everything else waits in settings.
3. Phone first, then desktop, then dev tools.
4. Never invent places or routes; say plainly when data is missing.

## Accessibility & Inclusion

Touch targets of at least 44 px on phones, keyboard reachable controls on desktop, readable contrast over the map.
