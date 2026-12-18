# CLAUDE.md

Project-specific guidance for AI coding agents.

## Project notes

- Layout: `bake/` offline node scripts (bake, bakeRaster, models, bench); `src/campus/` buildings, floors, plan drawing, exterior models; `src/map/ground/` OSM ground, roads, map dressing, terrain; `src/map/places/` POIs, campus places, amenities, label declutter, fuzzy match; `src/map/location/` GPS you-are-here dot, heading, motion, walk-in floor tracking and indoor dead reckoning on the nav graph (`reckon.ts`); `src/interior/` props, stairs, walk-view clipping; `src/route/` routing, playback, minimap and walk track; `src/camera/` camera modes, walk view, drone; `src/courses/` course search by code and the course card (`bake/courses.ts` writes `data/course_index.json` and `data/subjects/`), and how busy campus is through the day (`pulse.ts`, from `data/enrolment/`); `src/events/` public events from the clubs' calendars (`feeds.ts` FEEDS, read by the Worker on a timer), their places, search rows and card; `src/scooters/` shared scooters and e-bikes near campus from Lime's and Bird's feeds (`read.ts`, read by the Worker's `/api/scooters`), their markers, card and map note; `src/transit/` Calgary Transit's live buses: the Worker's read of the feeds (`read.ts`), the app's store (`live.ts`), a bus's place along its route (`along.ts`, drawn by `life/movers/liveBuses.ts`) and the stop card's departures (the schedule comes from `scripts/fetch_transit.py`; run it when Calgary Transit changes its timetable, or `/api/transit` fails and the simulated buses run); `src/dev/` `?dev` overlays; `src/offline/` service worker, offline cache and its UI (`bake/offline.ts` writes `dist/offline.json` and `dist/sw.js` after `vite build`); `src/ui/` React UI; `src/life/` time of day, seasons, winter, wind, water, traffic, animals. `src/` root keeps `main.ts` (wiring only), `boot.ts`, `stage.ts` (renderer, scene, loop), `quality.ts` (graphics levels), rendering (`look.ts`, `post.ts`, `shadows.ts`, `sky.ts`, `unchanged.ts`), `mesh.ts`, `bin.ts`, `geometry.ts` (shared primitives), `search.ts`, `astryx-themes.ts`. Tests sit next to their module.
- Testing in a browser: read `../docs/agent-testing.md` first, and add a low `quality=` to the URL (which level: that doc).
- Checking floor plan vs exterior model alignment: open the viewer with `?dev`. Without it, floors of a building whose exterior is shown are not drawn, so a misplaced plan cannot poke through.
- Campus theme: the source is `themes/campus/`, owned by the Astryx theme editor. Change settings with `npx astryx experimental theme editor set campus ...` (stored in `campus.settings.json`); hand-written overrides go in `themes/campus/campus.theme.ts`. Do not edit the other generated files there.
- `src/themes/campus/` is the copy the app imports through `src/astryx-themes.ts`. `npx astryx experimental theme editor show campus` rewrites it after each build of `themes/campus/`. Never edit it by hand; change `themes/campus/`, then run `show` to refresh the copy.

<!-- ASTRYX:START -->
Astryx v0.7.17 · 174 components
CLI: run every command as `npx astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then tokens (var(--color-*|--spacing-*|--radius-*)). No raw hex/px. No StyleX/Tailwind compiler here — don't use xstyle/utility classes directly. Some templates use StyleX and need a compiler plugin; see `astryx docs styling-overview`.
- THEMES: palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app (`editor set <name> spacing tight`), never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page: `editor how "<ask>"` names the `set … --on <part>` line. No app yet: `astryx experimental theme preview app <dir>` makes a starter app that shows the theme. To make or change a theme (colors, fonts, corners, spacing, a look from a picture), prefer the experimental theme editor over hand-written theme files: `astryx experimental theme editor new <name> --like neutral`, then `editor set <name> <thing> <value>` or `editor how "<what you want>"`; wire it with `astryx theme add <name>`; after each change look at it with `astryx experimental theme editor show <name> --png` (takes pictures of real components) and open the PNGs it writes; a theme change is not done until you have looked at the pictures. In code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any raw <div>/<span>, imported .css/@apply, or hardcoded #hex/px with the component or a token.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
