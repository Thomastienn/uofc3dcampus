# Testing the viewer in a browser

How an agent checks the app in a browser. Interactive checks: use Claude in Chrome (`mcp__claude-in-chrome__*`, real GPU). Headless or scripted runs only: the `agent-browser` CLI, which `shot.sh` uses. Steps: start a server, open a link straight to the view it needs, wait for the ready flag, screenshot. Every step below replaces a manual loop (mouse framing, search box typing, fixed sleeps, TEMP hooks in `main.ts`).

## Steps

1. `viewer/scripts/dev-up.sh` prints `URL=...` and `SESSION=...`. It reuses this worktree's vite, links `node_modules` and the baked `data/` from the main checkout, and skips the bake. Changed `models/` or a data source? Run `npm run models` or `npm run bake` in `viewer/` first; in a linked worktree that writes the main checkout's `data/`.
2. Screenshots: `viewer/scripts/shot.sh '<url-suffix>' out.jpg ['<suffix>' out2.jpg ...]` (needs the `agent-browser` CLI on `PATH`). Each shot waits for the ready flag and saves a 1000 px JPEG; two or more also write `out-montage.jpg`. Read the montage once instead of each image.
3. Interactive checks (Claude in Chrome): open `$URL/?dev&quality=verylow&...` in a new tab, then poll `document.documentElement.dataset.ready` until it is set (allow up to 150 s). Headless only, with `agent-browser`: `agent-browser --session $SESSION open "$URL/..."`, then `agent-browser --session $SESSION wait --fn "document.documentElement.dataset.ready" --timeout 150000`. Headless runs on software GL: the full campus takes ~35-65 s to get ready.
4. Done: `viewer/scripts/dev-down.sh`. It kills its own vite by pid and closes its `agent-browser` session. Close any tabs you opened with other tools yourself. `pkill -f vite` or `pkill -f agent-browser` kills your own shell (exit 144) and other agents' servers and sessions.

## Quality level

Add a low `quality=` to every test URL (e.g. `?quality=verylow`, `?dev&quality=low`) so test runs use little GPU on the dev machine. The URL value is not saved, so the user's own setting stays as it was. Levels are in `viewer/src/quality.ts`.

- `verylow` (default pick): the map alone. No textures, sky effects (time of day, night, seasons, clouds), surroundings, trees, parked or moving cars, buses, trains, birds, animals, street furniture, signals or indoor furniture, whatever their Settings switches say. Use for core features: search, routing, floors, location, UI.
- `low`: every feature, at lower resolution, with fewer trees and parked cars. Use when the task touches something `verylow` hides.
- Neither: the task is about how the map looks, or needs motion (wind, water, traffic): `low` and `verylow` hold still and redraw only on a change.

## Ready flag

`<html data-ready>` is set once the campus has loaded, the URL links below are applied and a frame has rendered: `"1"` loaded, `"error"` failed (read the page's console errors). Set in every mode.

## URL links (every mode)

| Param | Does |
|---|---|
| `?explore`, `?explore&b=MSC&floor=2`, `?explore&place=MS%20211` | Start at eye level outdoors, on a building floor or in a room. A close `#cam` sets an outdoor starting point. A route link takes precedence. See [Explore 3D](explore.md) for controls and checks. |
| `?explore=TFDL`, `?explore=MSC`, `?explore=TI` | Open a separate photo-based scene. Use Floor plan to switch to the building's mapped interior. |
| `?explore=ENG` | Stand in ENG 122 on floor 01, looking east along the Engineering hall (a real floor, not a scene). |
| `?b=MS&floor=2` | Opens a building, and a floor by id (`MS/F02`), its end (`F02`) or level (`2`, `02`, `B1`). |
| `?place=MS%20211` | Runs the search and picks the first hit: a room, place or building. |
| `?from=MS%20211&to=ST%20140` | Opens the route, on the opener's own route preferences (a link never carries them). Each end is search text, the first hit as `place` (`from`: rooms and places only; a building as `to` is walked to by its nearest way in). Repeat `to` for more stops, in visiting order; add `&loop` for a round trip. The Share button (place card and route header) builds these links; a route from "Your location" shares `?place=` of its destination only. |
| Unmatched `place`, `from` or `to` | The search box opens filled with that text and says the link's place was not found. |
| `#cam=x,z,dist,pitch,bearing` | Camera: ground target in world metres (x east, z south), distance m, pitch degrees above horizon (default 52), bearing compass degrees the camera faces (0 north). Applied after `b`/`place`, and live on `hashchange`. In `?dev` the hash follows the camera, so copy a view from the URL. |
| `?off=shells,labels,trees` | Turns off any layer, label or model switch (`layers`, `labels`, `models` = the whole group) for this load, not saved. A wrong name logs the valid ones. |
| `?shot` | Hides the loading screen, the UI overlay and the `?dev` log; the map and its tags stay. Wait for the ready flag. |
| `?quality=verylow\|low\|medium\|high` | Pins quality, not saved. Which level: Quality level above. |
| `?time=HH:MM`, `?date=MM-DD` | Pins the clock: night, winter (`?date=01-20` brings snow and the plow). |
| `?weather=-30,snow` | Sets the weather instead of the Open-Meteo feed (`life/weather.ts`): a feels-like °C, plus `snow` (falling, fresh, 20 cm down, icy) or `rain`; ground bare without `snow`. Holds on a pinned clock too. No lasting-snow date, so leaves follow the calendar. Routes lean inside by it unless the user set Inside or outside by hand or picked Fastest (clear `campusfinder.route` in localStorage to test). |
| `?phone=1` / `?phone=0` | Forces the touch path. The phone layout itself follows width: also set the viewport to 390x844. |
| `?dev` | Debug: nav graph, floors drawn through exteriors, on-screen console, `window.cf`, B/N/P keys fly to a bus/animal/plow, shift-click fakes the GPS fix. |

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
- `raw`: `{st, scene, camera, controls, campus, THREE}`, for anything the above lacks.

Need a scene handle `cf` lacks? Add it to `viewer/src/dev/api.ts`. `src/dev/hooks.test.ts` fails on `(window as any).__` and `// TEMP` in source.

## Gotchas

- `stats().gpu` containing `SwiftShader` means software rendering: frame times there say nothing about real devices. For perf, use a real GPU browser (e.g. Claude in Chrome), or launch `agent-browser` with `HEADED=1 shot.sh ...` or `--headed --args "--ignore-gpu-blocklist,--disable-backgrounding-occluded-windows,--disable-renderer-backgrounding"`. The first `open` after a launch with `--args` can stay on `about:blank`: open again.
- Changing only the `#cam` hash does not reload the page, so the ready flag is already set: `await cf.idle()` before the screenshot.
- Accessibility snapshots (`agent-browser snapshot -i`, Claude in Chrome `read_page`) list every map tag first. Scope them to the UI: `snapshot -i -s ".overlay"`, or read the `.overlay` element.
- `agent-browser` `os error 11` (`Resource temporarily unavailable`) means a busy headless page: retry the call once.
