# CLAUDE.md

Project-specific guidance for AI coding agents.

## Project notes

- Layout. Tests sit next to their module.
  - `bake/` offline node scripts that write the git-ignored files under `../data/` (order: `package.json` `bake`, `models`)
  - `src/first/` what a visit starts with, before the app's code is in: `../index.html` paints a first screen and starts the Worker `unpack.ts`, which fetches and unpacks the files the map is drawn from. `unpacked.ts` hands those out, `boot.ts` moves the first screen's bar and gives its search over to the overlay. What the entry (`main.ts`) imports holds back the map on a phone: a feature that first shows later goes in a chunk of its own (`import()`)
  - `src/campus/` buildings, floors, plan drawing (`plan/`), exterior models (`exteriors/`: the plain white city, first at every level and all there is at Very low, and the textured models), what is picked and what shows for it (`selection/`), the order everything loads in (`loadSequence.ts`), and the map as a past year (`years/`; `play.ts` plays them up to today, `schedule.ts` says when each building goes up, `site.ts` shapes its building site, `sites.ts` draws it, `view.ts` frames campus meanwhile)
  - `src/map/ground/` OSM ground, roads, terrain, the map's fills (`fills/`: `bake/ground.ts` joins and cuts them by `shapes.ts`), the scenery on it (`dressing.ts`, fetched only while Scenery is on), and the C-Train line (`rail/`: bed, ties, rails, overhead line; the trains run on its heights), road and car park paint (`paint/`; what was read off aerials in `seen.ts`)
  - `src/map/places/` POIs, campus places, amenities, car parks (`parking/`), the cards and rows of places (`cards/`), walking loops (`loops.ts`, from `data/loops.json`), areas closed for construction (`closedAreas.ts`), label declutter, fuzzy match (`match.ts`) and what search lists first (`rank.ts`)
  - `src/map/location/` GPS you-are-here dot, heading, motion, walk-in floor tracking and indoor dead reckoning on the nav graph (`reckon.ts`)
  - `src/interior/` props (those read off a floor's plan in `planProps/`), stairs, walk-view clipping
  - `src/route/` routing, its panels, the way in words (`steps.ts`), the nav graphs (`graphs.ts`), the nearest places by the walk and the door a route leaves or enters a building by (`walks.ts`), picking the start (`start/`: the Directions panel, places used lately, suggested starts), the route's lines and marks on the map (`line/`), playback, minimap and walk track (`walkthrough/`), the places that add least to a route as a stop (`stops/`), the steps read aloud (`voice/`: `due.ts` says which step when, `words.ts` how it is said), and the reach map (`reach/`: everywhere within some minutes' walk of a place; there too the Indoor links map mode's groups and lines, `joined.ts`), Meet in the middle (`meet/`: everyone's position live in a room at Cloudflare, `room/`: `room.ts` in the Worker, on `roomHere.ts` under vite, `talk.ts` what phone and room say; `live.ts` this phone's part, `middle.ts` finds the fairest place), and the page for guests to print (`sheet/`: `ways.ts` its ways, `words.ts` their few words, `map.ts` its map)
  - `src/camera/` camera modes, walk view, drone
  - `src/courses/` course search by code and the course card (`bake/courses.ts` writes `data/course_index.json` and `data/subjects/`; `seats.ts` words a section's seats and wait list, from `data/seats/`), and how busy campus is through the day (`pulse/`, from `data/enrolment/`), and what each degree says to take each year (`degrees/`, from `data/programs.json`, fetched when a search first asks for degrees), and the building a class is probably in (`where.ts`, from `data/class_buildings.json`), with when a course usually meets (also `where.ts`, from `data/course_patterns.json` by way of `data/subjects/`), and PASS study sessions with their rooms (`pass/`, from `data/pass.json`)
  - `src/events/` public events from the clubs' calendars and the performing arts season page (`feeds.ts` FEEDS, read by the Worker on a timer), their places, search rows and card
  - `src/dates/` the Registrar's academic dates (`read.ts` reads its page, for the Worker's timer in `feed.ts` and for `scripts/fetch_academic_dates.ts`, which writes the built-in copy `data/academic_dates.json`), their panel, search rows and calendar file
  - `src/notices/` the university's notices of closures and the like (`list.ts` says which are in force or ahead), their panel, search row and lines on a place's card; `feed.ts` in the Worker copies the file a GitHub job writes about hourly, which also carries the newest building hours: `src/campus/facts/facts.ts` lays them over the built-in ones, and `src/campus/facts/hours/dated.ts` reads their holiday column
  - `src/warnings/` official weather warnings over campus and bad air, in the weather pill (`read.ts` in the Worker; `list.ts` says which count now and in what words)
  - `src/recreation/` drop-in times and exam bookings of the gyms, pool, track and Oval, read live from the public schedules (`rooms.ts` maps their room names to places)
  - `src/osm/` the OpenStreetMap layer: every element of `data/osm_all.json` on campus (`bake/osm.ts` writes `data/osm/`), drawn in `layer.ts`, worded in `words.ts`
  - `src/findings/` what public records say of a place (`../data/findings/<topic>.json`, shape `../schema/findings.ts`): `bake/findings.ts` writes `data/found/`, one file per building, per building's rooms and per subject's courses, fetched when a card first needs it, never at start-up. `found.ts` holds the headings each topic goes under (a new topic needs a line in its GROUPS, else it shows last) and the map modes' finding keys (MODE_KEYS); also how figures are drawn (`figures/`: `alike.ts` finds those of one kind, shown as a table or bars; the charts), Campus in numbers (`?numbers`), the year card's figures, teachers' offices on the course card (from `data/instructor_offices.json`), single research awards (`AwardList.tsx`, from `data/awards.json`), and AEDs, help phones and street counts (`spots.ts`, `countLayer.ts`)
  - `src/staff/` the public staff directory: search rows and card, from `data/staff.json` by way of `data/found/`, fetched when a search first needs it. Never join it to what else the app knows of a person (`../PRODUCT.md`)
  - `src/booking/` booking a library room: its card and search rows, and `worker.ts`, the Cloudflare Worker behind every `/api/` path (booking, events, dates, occupancy, library hours, recreation, warnings, reports, meeting rooms); `libcal.ts` talks to the library and runs in the Worker and vite only
  - `src/occupancy/` how full each TFDL floor is (`read.ts` in the Worker), its usual day and history
  - `src/libraryhours/` the libraries' opening hours (`read.ts` in the Worker)
  - `src/report/` what users report: the dialog behind the flag on each card, and `receive.ts` in the Worker, which keeps reports in the D1 table `npm run reports` lists, grouped by card and kind with a count (each idea on its own)
  - `src/explore/` Explore 3D at eye level (`../docs/explore.md`): moving, collision, doors, walking on stairs (`stairs/`, no scene but `shaft.ts`), the halls and what dresses them, the ways between buildings (`links/`), and which floors are loaded, built and kept (`loading/`, in short turns by `src/paced.ts`)
  - `src/ultra/` the Ultra graphics level: loads the photo city from `../city/web/src/` and draws the app's scene over it
  - `src/dev/` `?dev` overlays
  - `src/offline/` service worker, offline cache and its UI (`bake/offline.ts` writes `dist/offline.json` and `dist/sw.js` after `vite build`)
  - `src/pages/` plain HTML pages for search engines and AI agents (buildings, food, study spots, parking, dates), with `robots.txt`, `sitemap.xml` and `llms.txt`: no scripts, not part of the app; `bake/pages.ts` writes them to `dist/` after `vite build`, so the dev server has none. `share.ts` is what a shared link shows in a chat: the Worker puts the name, a line and the picture of the room, building, place or route into the page it serves; a room, floor or place shows its floor plan or the map with a pin, a walk between two buildings the map with the way on it (`draw.ts`, made by `bake/cards.ts` into `../data/cards/`, 3 min the first time and then only what changed; `CARDS="MS ICT" node bake/cards.ts` for a few); a building, residence or artwork its view `share/<CODE>.jpg`, taken by `node scripts/share-pics.ts` (run it for a building whose model or name changed) The app's own title and description are in `index.html`
  - `src/ui/` React UI, with the search card (`search/`), and the Settings screen, its switches and the graphics setting in use (`settings/`). Its first chunk holds the first screen only: every panel, dialog and menu is listed in `later/parts.ts` and comes in a chunk of its own (`later/later.ts`), so list a new one there. The first screen's code (`App.tsx`, `SearchBar.tsx`, `LocateMe.tsx`) takes them from that list, never from their own modules but for types
  - `src/life/` time of day, seasons, winter, wind, water, traffic, animals (all fetched by `start.ts` once the graphics level shows any), and the real night sky (`nightsky/`: `places.ts` where the moon and planets are, `stars.ts` draws them with `data/stars.json`, `above.ts` names what one looks up at). It is a surprise: nothing in the app may mention it beyond its credit in Settings
  - `src/` root keeps `main.ts` (wiring only), `stage.ts` (renderer, scene, loop), `quality.ts` (graphics levels), rendering (`post.ts`, `unchanged.ts`, and `lighting/`: the lit ground `look.ts`, the bare land under the map `land.ts`, the sun's shadow fit, the sky reflections), `mesh.ts`, `bin.ts`, `geometry.ts` (shared primitives), `search.ts`, `astryx-themes.ts`
- Testing in a browser: read `../docs/agent-testing.md` first, and add a low `quality=` to the URL (which level: that doc).
- Checking floor plan vs exterior model alignment: open the viewer with `?dev`. Without it, floors of a building whose exterior is shown are not drawn, so a misplaced plan cannot poke through.
- Campus theme: the source is `themes/campus/`, owned by the Astryx theme editor. Change settings with `npx astryx experimental theme editor set campus ...` (stored in `campus.settings.json`); hand-written overrides go in `themes/campus/campus.theme.ts`. Do not edit the other generated files there.
- `patches/` changes the installed Astryx `BottomSheet` (`npm install` applies it): an `openingHeight` prop, so the phone sheet opens at a low stop and a handle tap or a swipe up raises it smoothly. Recheck it on every Astryx upgrade. After a patch change run `npm ci` where `node_modules` lives (worktrees borrow the main checkout's) and restart vite.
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
