# Testing the viewer in a browser

How an agent checks the app in a browser. Interactive checks: use Claude in Chrome (`mcp__claude-in-chrome__*`, real GPU). Headless or scripted runs only: the `agent-browser` CLI, which `shot.sh` uses. Steps: start a server, open a link straight to the view it needs, wait for the ready flag, screenshot. Every step below replaces a manual loop (mouse framing, search box typing, fixed sleeps, TEMP hooks in `main.ts`).

## Steps

1. `viewer/scripts/dev-up.sh` prints `URL=...` and `SESSION=...`. It reuses this worktree's vite, which stops after 15 min with no page open and no request (run the script again: same URL), links `node_modules` and the baked `data/` from the main checkout, and skips the bake. Changed `models/` or a data source? Run `npm run models` or `npm run bake` in `viewer/` first. In a linked worktree, run `viewer/scripts/own-data.sh` once before all of this: it copies the baked `data/` (130 MB, under a second). Without it a bake, `build_graph.py` and `dev-up.sh` itself (it bakes the terrain again when `terrain.json` is newer, as in a fresh worktree) write through the links into the main checkout's `data/`.
2. Screenshots: `viewer/scripts/shot.sh '<url-suffix>' out.jpg ['<suffix>' out2.jpg ...]` (needs the `agent-browser` CLI on `PATH`). It draws on the real GPU without a window, prints which GPU, and prints one path: the picture, or with several the montage. Read that one. At most 2 of these run at once on this machine; a third waits its turn, so allow it a few minutes. Put suffixes that differ only in `#cam` next to each other: they share one page load, so each extra view takes under a second. Other pictures: `viewer/scripts/montage.sh <in>... <out>` (plain `magick montage` finds no font here).
   - `shot.sh --cases <out-dir> [<name>...]` takes the views of `viewer/scripts/visual-cases.txt`, one per visual bug the user reported. Compare the montage with the notes there.
   - `node viewer/scripts/first-look.mjs <url> <out-dir> [<name>...]` takes the cards, lists and dialogs listed in its `SURFACES` as they open, on a phone (`.phone`, and `.up` with the sheet raised) and a desktop, and counts its words, controls and lines; `--compare <before> <after>` sets two runs side by side. The rule they are held to: DESIGN.md, The First Look Rule.
   - `ANGLE=gl-egl shot.sh ...` draws on the Intel GPU, which desktop browsers use by default; the default is the NVIDIA one. Check Ultra and shader changes on both.
   - `python3 viewer/scripts/aerial_pair.py <out-dir> <x>,<z> [<x>,<z>...]` sets the City's aerial of September 2026 beside the app from straight above, per 60 m square: use it to check what stands outdoors, and where, against the real campus. Give all squares in one call: they share one page load.
   - `python3 viewer/scripts/aerial.py <x0> <z0> <x1> <z1> <out.jpg> [<scale>]` crops that aerial alone, with no browser: use it to read a position or a size off the photo in world metres. Both mark what the map has placed there. The photos are unlicensed: never commit a tile or a picture made from them.
3. Interactive checks (Claude in Chrome): open `$URL/?dev&quality=verylow&...` in a new tab, then poll `document.documentElement.dataset.ready` until it is set (allow up to 150 s). With `agent-browser` instead: first `export AGENT_BROWSER_ARGS=--ignore-gpu-blocklist,--use-angle=vulkan` (real GPU; keep it set for every call, a call without it restarts the browser on a blank page) and `export AGENT_BROWSER_IDLE_TIMEOUT_MS=1200000` (a forgotten browser closes after 20 min), then `agent-browser --session $SESSION open "$URL/..."` and `agent-browser --session $SESSION wait --fn "document.documentElement.dataset.ready" --timeout 150000`.
   - Smoothness of Explore: `node viewer/scripts/walk-bench.mjs before=<url> after=<url>` walks a fixed route in turns on two builds (`vite preview`) and compares their frame times. A busy machine shows up as slow frames: compare medians.
4. Done: `viewer/scripts/dev-down.sh`. It kills its own vite by pid and closes its `agent-browser` session. Close any tabs you opened with other tools yourself. `pkill -f vite` or `pkill -f agent-browser` kills your own shell (exit 144) and other agents' servers and sessions.

## Quality level

Add a low `quality=` to every test URL (e.g. `?quality=verylow`, `?dev&quality=low`) so test runs use little GPU on the dev machine. The URL value is not saved, so the user's own setting stays as it was. Levels are in `viewer/src/quality.ts`.

- `verylow` (default pick): the map alone. No textures, sky effects (time of day, night, seasons, clouds), surroundings, trees, parked or moving cars, buses, trains, birds, animals, street furniture, signals or indoor furniture, whatever their Settings switches say. Use for core features: search, routing, floors, location, UI.
- `low`: every feature but the aerial ground, at lower resolution, with the lightest building models and fewer trees and parked cars. Use when the task touches something `verylow` hides.
- Neither: the task is about how the map looks, or needs motion (wind, water, traffic): `low` and `verylow` hold still and redraw only on a change.

## Ready flag

`<html data-ready>` is set once the campus has loaded, the URL links below are applied and a frame has rendered: `"1"` loaded, `"error"` failed (read the page's console errors). A new `#cam` hash clears it until that view is drawn. Set in every mode.

## URL links (every mode)

| Param | Does |
|---|---|
| `?explore`, `?explore&b=MSC&floor=2`, `?explore&place=MS%20211` | Start at eye level outdoors, on a building floor or in a room. A close `#cam` sets an outdoor starting point. A route link takes precedence. See [Explore 3D](explore.md) for controls and checks. |
| `?explore=TFDL`, `?explore=MSC`, `?explore=TI`, `?explore=ENG` | Stand in the building's main hall on its real floor: library 151, Mac Hall 249, Taylor Institute 132Z, Engineering 122. The spots are in `viewer/src/explore/places.ts`. |
| `?b=MS&floor=2` | Opens a building, and a floor by id (`MS/F02`), its end (`F02`) or level (`2`, `02`, `B1`). |
| `?place=MS%20211` | Runs the search and picks the first hit: a room, place or building. |
| `?from=MS%20211&to=ST%20140` | Opens the route, on the opener's own route preferences (a link never carries them). Each end is search text, the first hit as `place` (a building at either end is left or walked to by the way in with the shortest walk). Repeat `to` for more stops, in visiting order; add `&loop` for a round trip. Share link in the menu of a place's or route's card builds these links; a route from "Your location" shares `?place=` of its destination only. |
| `?meet=<id>` | Opens a live meeting as a friend's link does. Its room is made only by Share my location in the app (then `JSON.parse(localStorage["campusfinder.meet"]).id`), so any other id says the meeting is over. Under vite a room lives in the server process: a vite restart ends it. Two people need two `agent-browser --session`s; headless Chrome blocks the position, so give it one with `--init-script` that replaces `navigator.geolocation`. |
| Unmatched `place`, `from` or `to` | The search box opens filled with that text and says the link's place was not found. |
| `#cam=x,z,dist,pitch,bearing` | Camera: ground target in world metres (x east, z south), distance m, pitch degrees above horizon (default 52), bearing compass degrees the camera faces (0 north). Applied after `b`/`place`, and live on `hashchange`. In `?dev` the hash follows the camera, so copy a view from the URL. |
| `?off=shells,labels,trees` | Turns off any layer, label or model switch (`layers`, `labels`, `models` = the whole group) for this load, not saved. A wrong name logs the valid ones. |
| `?shot` | Hides the loading screen, the UI overlay and the `?dev` log; the map and its tags stay. Wait for the ready flag. |
| `?theme=dark\|light` | The Theme setting, not saved. |
| `?quality=verylow\|low\|medium\|high` | Pins quality, not saved. Which level: Quality level above. |
| `?time=HH:MM`, `?date=MM-DD` or `YYYY-MM-DD` | Pins the clock: night, winter (`?date=01-20` brings snow and the plow), and what is said of today on building and car park cards, of waitlists, reserved seats and PASS study sessions on a course card (`?date=2026-11-16` is in Fall 2026: a day tests PASS only in a term of `data/pass.json`), in Notices, and in How busy? (`?date=2027-02-15` is Family Day). Without a year it is this year's. Booking, events and live feeds keep the real time. |
| `?map=3D`, `?map=2D` | The tilted or the flat map for this load, unsaved. Without it a phone (`?phone=1`) starts in 2D and anything else in 3D, unless the browser has a saved pick. A `#cam` with a pitch under 89 opens 3D where there is no saved pick. |
| `?year=2010` | Shows campus as a past year (Layers, Past years), 1960 up to last year; anything else is ignored. Its own switch: the year in `?date=` moves only the season and the hours said of "today", never the buildings. A route, Explore 3D or a building not there yet returns the map to today. The counted cars need `quality=low` or higher. |
| `?course=CPSC%20331`, `?degree=<code>&plan=<name>`, `?award=<id>`, `?event=<title>&at=<start, ms>&by=<host>`, `?person=<their directory page, without https://>`, `?list=clubs&q=chess&kind=` | Opens a card or a list of the panel, as Share link in its menu writes it. The lists and what each parameter means: `viewer/src/camera/cardLink.ts`. |
| `?find=coffee`, `?find=free%20food&guess` | Pins and lists the places of a topic or search; `&guess` where they are guesses at what the words are for. |
| `?reach=MS%20211&min=5` | Opens the reach map from a place, never a building; `min` 1 to 20, 10 without it. |
| `?numbers` | Opens Campus in numbers (`viewer/src/findings/`). Findings come from `data/found/`: run `node bake/findings.ts` in `viewer/` after a change in `data/findings/`. |
| `?weather=-30,snow` | Sets the weather instead of the Open-Meteo feed (`life/weather.ts`): a feels-like °C, plus `snow` (falling, fresh, 20 cm down, icy) `rain`, or `overcast` (a closed sky, on High a grey day); ground bare without `snow`. Holds on a pinned clock too. No lasting-snow date, so leaves follow the calendar. Routes lean inside by it unless the user set Inside or outside by hand or picked Fastest (clear `campusfinder.route` in localStorage to test). |
| `?phone=1` / `?phone=0` | Forces the touch path. The phone layout itself follows width: also set the viewport to 390x844. |
| `?dev` | Debug: nav graph, floors drawn through exteriors, on-screen console, `window.cf`, B/N/P keys fly to a bus/animal/plow, shift-click fakes the GPS fix. Dev tools, Meet made-up friends: three friends and you walk to a meeting at three times walking pace (`src/dev/friends.ts`). |

## `window.cf` (`?dev` only)

Every call returns plain JSON. Run them with your tool's JavaScript eval. Print results with `.then(JSON.stringify)`, e.g. `cf.stats().then(JSON.stringify)`; with `agent-browser eval` a bare object prints as `}`. Wrap your own code in `(()=>{...})()`: a top-level `const` fails on the second run.

- `ready`: promise, settles with the ready flag.
- `idle()`: resolves after the next rendered frame once nothing loads and no camera flight runs. Await it after any move, before a screenshot.
- `look(x, z, {dist, pitch, bearing, y})`, `lookLatLon(lat, lon, opts)`: map camera, same angles as `#cam`. Returns `view()`.
- `view()`: `{x, z, y, dist, pitch, bearing}`.
- `go(code, floor?)`: opens a building and floor, returns its floors, or `{error}` listing valid codes or levels.
- `rooms(code)`: `[{label, floor, level, x, z}]`.
- `stats()`: draw calls, triangles, geometries, textures, programs over one frame; quality, buildings, exteriors shown, `gpu`.
- `y(x, z)`: ground height.
- `raw`: `{st, scene, camera, controls, campus}`, for anything the above lacks. `camera.position.constructor` is three's `Vector3`.

Need a scene handle `cf` lacks? Add it to `viewer/src/dev/api.ts`. `src/dev/hooks.test.ts` fails on `(window as any).__` and `// TEMP` in source.

## Frame times

`node city/web/app_cmp.mjs <app url> [high,ultra] [60]` runs the same views and camera moves per quality level and prints timings (`dev-up.sh` links its `puppeteer-core` into a worktree). Comparing two builds: run it once per URL. Extend it; do not write a new puppeteer script.

`node viewer/scripts/frame-time.mjs before=<app url> after=<app url>` compares two builds at eye level on High, on the Intel GPU: what a change to the look costs.

`node viewer/scripts/textures.mjs <app url> gl-egl` fails when a shader of High reads more than 16 textures, the most Windows, Mac and iPhone browsers allow. This PC allows 32, so a 17th looks fine here. CI runs it too.

## Gotchas

- A GPU name containing `SwiftShader` (`stats().gpu`, or the `gpu:` line of `shot.sh`) means software rendering: high quality may never get ready, and frame times say nothing about real devices.
- The first `open` after a browser launch with `--args` can stay on `about:blank`: open again.
- `shot.sh '?explore=TI'` photographed the outdoor start, not the hall: for indoor Explore views, check what the picture shows.
- Accessibility snapshots (`agent-browser snapshot -i`, Claude in Chrome `read_page`) list every map tag first. Scope them to the UI: `snapshot -i -s ".overlay"`, or read the `.overlay` element.
- `agent-browser` `os error 11` (`Resource temporarily unavailable`) means a busy headless page: retry the call once.
