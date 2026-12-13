# Campus city render (experiment)

University of Calgary and the surrounding 13 km, built from public data only, following the method of
<https://gizmo-labs.com/guides/claude-code-blender-city/>. Nothing here uses the models, data or code of the main app, except the
optional test in "The app's buildings in this light".

## Run

`make data` downloads and processes everything, `make scene` writes `out/city.blend`, `make stills` renders the five 4K views,
`make strip` renders the five-stage comparison. Cameras are in `pipeline/config.py`; moving one needs no scene rebuild.

`blender.sh` runs Blender with a hard 6 GB memory cap, no swap, four threads and idle disk priority, and refuses to start with
less than 7 GB free. Peak use is 5.2 GB for a 4K frame. `out/city.blend` points at full-size photos: opening it in the
Blender window and switching to the rendered view loads all of them, without the cap.

## Where this differs from the guide

- Building heights and roof levels are measured from lidar (surface minus ground), not estimated from tags.
  Map tags are used only where the lidar is out of date: building sites, newer buildings, thin links.
- Trees are measured from the lidar canopy, filtered by how green the photo is.
- The sun direction (azimuth 96, elevation 30) was fitted to the shadows in the photo.
- The ground uses four photo tiers: 0.1 m at the campus core, then 0.2 m, 1 m and 14 m.
- The horizon is the Copernicus 30 m elevation model, lowered for the curve of the earth, so the Rockies are the real ones.
- Houses have pitched roofs across the whole city, not only near the centre.
- Roofs show their own pixels of the photo, corrected for the lean of the photo.
- Haze is a shader on camera rays, not a volume. Its materials must keep `emission_sampling = "NONE"`, or Cycles builds a
  light tree over every triangle (about 3.5 GB).

## Browser version (`web/`)

The same city in WebGL2 with three.js, free to fly through. `make web-data` builds `web/data` (2.1 GB, needs `make data` and
`make scene` first), `make web` opens it in Chrome on the NVIDIA GPU. Keys 1 to 9 and 0 jump to the cameras. Plain Chrome on this
laptop uses the Intel GPU, which was not tried.

- Light is baked from the lidar heights (`w3_light.py`): sky light and bounced light in two volumes. Direct sun uses three
  shadow maps at run time. The sky and the colour transform are taken from Blender, so the colours match the stills.
- Trees have four levels: twigs under 90 m, leaves to 260 m, large leaves to 620 m, then pictures.
- Parked cars are found in the photo (`w6_cars.py`, `w7_cars.py`) and drawn as 3D bodies. Which end is the front is a guess.
- Every still view keeps adding samples, so the picture gets cleaner for about 400 frames after the camera stops.
- It opens in an orbit view (`orbit.js`) that copies the CampusFinder map camera: same controls, tilt limit, lens and opening
  view. O switches to free flight and back. It reads and writes the same `#cam=x,z,dist,pitch,bearing` links, so a link from
  the app with `?dev` shows the same view here, and the other way round. `orbit_cmp.mjs <app url>` runs the same links and mouse
  moves in both: the end views agreed within 0.2 m and 0.1 degrees. `node --test` covers the link maths.

It needs a desktop GPU with BC7 textures, `EXT_clip_control` and 20 texture units, about 4.1 GB of GPU memory and 2.1 GB of data.

Moving through it in a real Chrome window (1880x855, 144 Hz display, RTX 4060 Laptop), four seconds per move:

| Move | Average | Slowest frames |
|---|---|---|
| walk under trees | 53 fps | 28 ms |
| turn at street level | 61 fps | 21 ms |
| fly at 36 m | 69 fps | 21 ms |
| fly at 330 m | 75 fps | 21 ms |

Redrawing the near shadow map costs up to 4 ms in one frame. The last moving frame of each move was compared by eye with the
same view at rest: no trails seen. Only the middle of one frame per move was looked at.

GPU time per frame with the camera still, headless Chrome:

| View | 1080p | 4K |
|---|---|---|
| hero | 6.1 ms | 15.3 ms |
| drone | 7.1 ms | 16.1 ms |
| plaza (worst of the street views measured at 4K) | 10.6 ms | 24.7 ms |

These depend on the GPU clock, which moves with the power limit; throttled runs took up to four times as long. A frame has 212 to
275 draw calls and 7 to 17 million triangles.

Tools: `shot.mjs` takes pictures and timings, `cmp.py` compares them with the Cycles stills, `window.mjs` runs the moving test
(`motion.js`) in a real window.

Known limits of the browser version:

- Compared with the Cycles stills the mean colour is 3 to 6 levels of 255 brighter on four of the five views (downtown matches).
  The worst area, the middle distance of the rockies view, is up to 19 brighter.
- Street level is clearly weaker than the aerial views. The ground there is the 0.1 m photo, stretched, with the shadows and cars
  of the photo still in it. Tree crowns have visible lumps and all cars share one simple body.
- Some cars are missing, some are placed on tree shadows or road markings.
- Reflections in glass come from the height field and the sky, not from the real scene.
- `make web-data` has not been run from nothing in one go. Each step was run on its own.

## The app's buildings in this light (test for an Ultra level)

`?models` swaps the measured buildings of the middle block for the app's own models (21 models), `?models=3000` does it for the whole
campus (122). `?lite` leaves out the sharpest level of the ground photos. All of it: `cd web && ./chrome.sh '?models=3000&lite'`.
It reads the app's files through three links in `web/data` (ignored by git): `app_models`, `app_models.json` and `app_terrain.json`,
pointing at `data/models`, `data/models.json` and `data/terrain.json` of the main checkout, plus a copy of `cache/z0.json`.

- `models.js` places and merges the models, and drops measured walls and roofs within 2.5 m of them. `model.glsl.js` lights them.
- The baked light was made from the measured shapes but fits the models: no dark patches in the four views looked at.
- `block_cmp.mjs` takes the same four views of the app, the city and the mix.
- GPU time at 1600x900, camera still: 6 to 15 ms with or without the models. The spread comes from the GPU clock, so the cost of the
  models is too small to tell from these runs. Frame rate while moving was not measured with the models.
- Download, gzip: 1390 MB in full, about 660 MB with `?lite`. The largest parts of those 660 are photos (250), the city mesh (120),
  baked light (142) and heights (95). The app's models add about 14 MB. The page does not unpack gzip yet; these are measured file
  sizes, not a measured download.
- Cloudflare (docs read 2026-12-12): a static file may be 25 MiB and a version may have 20,000 files on the free plan, with free and
  unlimited requests, so the data has to be cut into about 30 pieces. The service worker must leave it out of the offline copy.
- Missing next to the app: floors, labels, routes, night, seasons, weather and moving things. Windows show made-up rooms.

## Ultra in the app

A graphics preset of the app in this worktree (not committed, not merged). Run `viewer/scripts/dev-up.sh`, then
`city/web/chrome.sh 'http://localhost:<port>/?quality=ultra'` (plain Chrome picks the Intel GPU), or pick Settings, Graphics, Ultra.

- `city/web/src/city.js` is the city on any renderer; `main.js` is its own page around it. `viewer/src/ultra.ts` draws it in the
  app's canvas with the app's camera, then the route line and location dot (layer `OVER`). Labels are HTML on top.
- `data/ultra` is a link to `web/data`, ignored by git and left out of the Cloudflare upload. Do not run the app's build here: it
  would copy the 2 GB behind the link, and the offline file list would need to leave it out.
- Open buildings, walk and follow views, the 2D map and the map modes (zones, parking, height) are drawn as High, at the real time
  and season: on a winter evening, opening a building goes from a summer day to a snowy night. Missing files or an unfit GPU fall back to High with a message.
- Not in Ultra: time of day, seasons, weather, moving traffic, animals, the closed-building tint on a route, and the Models and
  Layers switches. Changing a graphics setting other than Resolution or Smooth edges leaves Ultra.
- Both worlds stay loaded, and the city's GPU memory is freed only by a reload.

`node app_cmp.mjs <app url> high,ultra [60]`, headless Chrome, RTX 4060 Laptop, 1920x1080, camera turning and sliding for 4 s:

| view | High: fps at 60 Hz, GPU ms | Ultra: fps at 60 Hz, GPU ms | High, no limit | Ultra, no limit |
|---|---|---|---|---|
| air | 59, 5.2 | 59, 4.9 | 85 fps | 86 fps |
| quad | 59, 4.9 | 58, 7.3 | 100 fps | 66 fps |
| tower | 57, 5.0 | 56, 9.3 | 77 fps | 53 fps |
| street | 58, 4.4 | 52, 7.6 | 90 fps | 53 fps |

GPU memory 0.9 GB against 4.2 GB, ready in 8 s against 26 to 30 s from the local disk. Street at 60 Hz: 13 of 156 frames took over
25 ms (High 4 of 175). One run each; without a limit the frame times are uneven, as the GPU queue fills.

## Plan: Ultra as a preset like any other (in progress, 2026-12-12)

Goal: the same link at `quality=high` and `quality=ultra` shows the same state, with no view drawn as High. Slices, in order:

1. Shaders take time and season as uniforms (`uGiK`, `uSkyH`, `uSkyTop`, `uGlow`, `uDisc`, `uDay`, `uCold`, `uLeaf`), neutral on
   the baked summer morning. Written, not yet compiled or looked at; nothing sets the uniforms yet.
2. `season.js`: fills them from the app's own sun, sky and season values, and redraws the shadow maps when the sun moves.
3. Buildings one by one: `aB` per vertex and the `tLook` texture (tint, shown), read from the app's exteriors.
4. The last pass also writes depth, then the app's scene is drawn over it without what the city replaces. Layer `OVER` goes.
   Ground heights of app and city differ: median 0, 90% within 0.5 m, so the ground's depth is pushed back a little.
5. Walk, open buildings, 2D and the map modes in Ultra. The scene's alpha carries 2 for ground and 4 for a campus building.
6. Settings: Ultra offered only where its files and the GPU allow it; other settings keep it on.
7. Build and offline list leave out `data/ultra`; check High against Ultra by eye; merge, moving the data with the branch.

## Where this stands (2026-12-12) and what is open

Works in the app on this branch only. Open, most visible first:

1. Season jump: Ultra is always a summer day, while the views drawn as High use the real time and season. Undecided: make High use a
   summer day while Ultra is on (small), or make Ultra follow the time and season (large).
2. Missing in Ultra: night, weather, snow, traffic, animals, the closed-building tint.
3. Stutter, worst at street level. Cause not proven. Suspects: sorting 232k trees on the CPU (`trees.update`, about 2.4 ms a frame
   while moving) and redrawing the near shadow map every 40 m.
4. Weight: 4.2 GB of GPU memory, about 30 s to load, 2.2 GB of data.
5. Before publishing: cut the data into pieces for Cloudflare, try a production build, check the rights to the photos.

The data is not in git: `cache/` (2.4 GB), `out/` (0.6 GB) and `web/data/` (2.1 GB) exist only in this worktree's folder, with the
`data/ultra` link. Keep the folder. Without it everything has to be made again, and `make data` is untested from nothing.

## Known limits

- Facades are generated from a style per building (glass, concrete, brick), not from photos of the real walls.
- The photo has its own shadows and cars baked in. They sit under the rendered shadows.
- Curved roofs are draped over 1 m lidar and look soft up close. Trees outside the inner 3.4 km are simpler.
- The asset check (`qa_check`, render profile) does not pass. It was run on one 500 m tile of the campus centre, one tree of
  each kind and the lamp, and these findings were accepted:
  - Coplanar overlaps, mostly trim on trim of one material, but also between materials (concrete and roof 306 pairs, concrete
    and glass 176, gravel and metal 70, glass and metal 64). No speckle was found at those joins in the 4K quad view at full
    size. They would flicker in a real-time viewer.
  - Detached, enclosed and duplicate-vertex findings: faces are stored unwelded, window panes are inset quads and leaves are
    loose cards.
  - The multi-angle review sheets were not made; the five rendered views were inspected instead.
- `make data` has not been run from nothing in one go. Each stage was run on its own.

## Credits

Map: OpenStreetMap contributors (ODbL). Elevation: NRCan HRDEM, Copernicus DEM. Imagery: Esri World Imagery and its providers
(reference only, never committed). Sky and surface textures: Poly Haven (CC0).
