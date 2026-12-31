# Campusfinder verification map

What users can do, how they get there, and what proves it works. Read this page, then the feature's file.

## Baseline preconditions

- `viewer/scripts/dev-up.sh` ran in this worktree and `ui.sh doctor` prints `ok`.
- `U=.claude/skills/verify-campusfinder/ui.sh`, run from the worktree root.
- Each recipe starts with its own `$U open`, which resets saved settings and pins 15 July, 13:00, 20 °C, `verylow`.
- Data is the real campus, baked from `data/`. Names and numbers below were seen on 2026-12-14; when data changes, an exact number may move and the shape must hold.

## Driving conventions

- Commands are literal. Names are exact: copy the `·` and the curly `’` from here or from `$U tree`.
- `SB='Search rooms, buildings, places, courses, degrees, events and staff'` is the search field's label.
- Phone: the same recipes with `PHONE=1 $U open ...`. The card is a bottom sheet there.
- The sheet's rise (after an Astryx upgrade or a change to `viewer/patches/`): `PHONE=1 $U open '?b=MS&floor=2'`, then `node .claude/skills/verify-campusfinder/sheet-rise.mjs <SESSION of dev-up.sh> tap`, and again after a fresh `open` with `up200` and `body`. It must start low (`start top=628` of 844), end near `384`, and pass through 10 or more positions after the release (`distinct tops`); on `up200` the `max finger error` stays near 15 px. One position, or a start at the top, means the patch is not installed: `npm install` in `viewer/` where `node_modules` lives.

## Proof and skip reporting

- `$U proof <feature>-<step>` before and after the action that matters.
- Name the sub-feature ID and the entry point with each artifact.
- An entry point you could not reach: give the command and what it printed. Never count it as proved by another one.

## Feature entry contract

An H1 and one paragraph, then four H2s: `Sub-features`, `How to get to it (user POV)`, `Driving it with ui.sh`, `Gotchas`. User paths, handles and visible results only; no implementation.

## Features

- [Search](./search.md): find a room, building or place; the empty state; place links.
- [Directions](./directions.md): route between two places, preview, options, route links.
- [Buildings and floors](./buildings.md): building card, floor picker.
- [Map modes](./map-modes.md): colour the map by open now, study spots and more, with a legend.
- [Notes](./notes.md): one line left at a place, on cards, in a list and on the map.
- [Explore 3D](./explore.md): eye-level view, teleport, back to the map.
- [Courses](./courses.md): what a course leads to, how it is graded, past terms, courses with no prerequisites or no final exam.
- [Lists to browse](./lists.md): what's on, rooms to book, my classes, programs, awards, co-op, parking.

Not mapped yet: Settings, Nearby, location (GPS), offline, drone view, other campuses.
