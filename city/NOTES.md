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

It needs a desktop GPU with BC7 textures, `EXT_clip_control` and 20 texture units, 2.2 GB of data and up to 4.1 GB of GPU memory (measured
before the work of 2026-12-13, which lowered it).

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
It reads the app's files through the link `web/data/app` to the repository's `data` (ignored by git: `ln -s ../../../data web/data/app`), plus a
copy of `cache/z0.json`.

- `models.js` places and merges the models, and drops measured walls and roofs within 2.5 m of them. `model.glsl.js` lights them.
- Their roofs show the photo, shifted by the app's per-building lean as in High; the one lean of `sunfit.json` was metres off on TFDL.
  The photo's own shadows stay on them at every hour, as on the ground.
- The baked light was made from the measured shapes but fits the models: no dark patches in the four views looked at.
- `block_cmp.mjs` takes the same four views of the app, the city and the mix.
- GPU time at 1600x900, camera still: 6 to 15 ms with or without the models. The spread comes from the GPU clock, so the cost of the
  models is too small to tell from these runs. Frame rate while moving was not measured with the models.
- Download, gzip: 1390 MB in full, 663 MB as packed for the app (`data/ultra`, below). The largest parts of those 663 are photos (260), the
  city mesh (120), baked light (142) and heights (95). The app's models add about 14 MB.
- Cloudflare (docs read 2026-12-12): a static file may be 25 MiB and a version may have 20,000 files on the free plan, with free and
  unlimited requests.
- This page alone has no floors, labels, routes, night, seasons, weather or moving things. Windows show made-up rooms.

## Ultra in the app

A graphics preset of the app like the others: the same link at `quality=high` and `quality=ultra` shows the same state. Run
`viewer/scripts/dev-up.sh`, then `city/web/chrome.sh 'http://localhost:<port>/?quality=ultra'` (plain Chrome picks the Intel GPU), or
pick Settings, Graphics, Ultra. It is offered only where the GPU can draw it and the site has its files.

- `city/web/src/city.js` is the city on any renderer; `main.js` is its own page around it. `viewer/src/ultra/city.ts` draws it in the
  app's canvas with the app's camera, then the app's scene over it, less what the city replaces (`replaced.ts`). The city writes
  depth, so traffic, open floors, animals and routes sit in it. The app's lawns and roads lie 0.7 to
  0.95 m under the land's height, so the city's ground is pushed 1.25 m back in depth.
- Two cases show the app's own scene, as in High: the other campuses (the city's photos and models are good on the main campus only;
  `campusAt`) and Scenery off, which is the map alone.
- Time of day: `viewer/src/ultra/light.ts` turns the app's palette into shares of the summer morning the light was baked for. The
  sky picture turns with the sun; the bounced light is only dimmed and tinted, not baked again.
- Seasons: `city.dress()` takes the app's own snow, ice, grass, litter and leaf values. It also takes which buildings show and
  their tint, the share of trees, the Models and Layers switches and the map modes. Shadow maps are drawn again when the sun moves.
- The scene's alpha carries 2 for ground and 4 for a campus building until `MERGE` (`post.js`), which paints the map modes.
- `data/ultra` (71 files, 663 MB) is in git and goes out with the build, so every copy of the app offers Ultra. `node web/build/pack.mjs` makes it from
  `web/data`: parts of 24 MiB at most, zipped where that helps, photos without their sharpest level. Run it after `make web-data`, and commit
  it rarely: git keeps every version. `unzip.js` unpacks the zipped parts in workers. The offline copy leaves it out (`offline/files.ts`).
- The photos are unlicensed. They are in the repository and on the site by the owner's decision (2026-12-13): private repository, not
  commercial, a small group of students.
- Both worlds stay loaded, and the city's GPU memory is freed only by a reload.
- `web/state_cmp.mjs` takes 43 states (night, winter, fall, weather, open building, walk, 2D, map modes, switches, campuses) in High and Ultra.
  Looked at side by side on 2026-12-12. From the air by day, mean brightness was within 6%. A low evening view was 18% brighter, a snowy night 26%
  brighter and the street at night 35% darker than High.

`node app_cmp.mjs <app url> high,ultra [60]`, headless Chrome, RTX 4060 Laptop, 1920x1080, camera turning and sliding for 4 s:

| view | High at 60 Hz: fps, GPU ms, frames over 25 ms | Ultra at 60 Hz |
|---|---|---|
| air | 51, 6.4, 16 of 152 | 49, 6.2, 19 of 150 |
| quad | 56, 6.0, 6 of 169 | 48, 8.2, 21 of 141 |
| tower | 50, 6.0, 18 of 150 | 40, 10.2, 40 of 121 |
| street | 56, 4.5, 5 of 168 | 43, 8.8, 42 of 128 |

GPU memory 0.9 GB against 4.2 GB, ready in 10 s against 29 s from the local disk. One run each, before the work below.

### Weight of the switch (2026-12-13)

Switching from High to Ultra, headless Chrome, RTX 4060 Laptop, 1500x900, development server, files in the disk cache, old and new in turn:

| | Before | After |
|---|---|---|
| Switch | 12 to 21 s | 5.0 to 5.4 s |
| Processor time for it | 31 to 42 s | 13 to 14 s |
| Read from the server | 2.2 GB | 1.2 GB |
| Browser RAM at most (RSS) | 3.1 to 3.3 GB | 2.3 GB |
| Browser RAM settled (PSS) | 3.3 to 3.5 GB | 2.1 to 2.4 GB |
| The same after a forced collection | 2.1 GB | 1.9 GB |
| Script memory after a forced collection | 503 MB | 265 MB |
| GPU memory | 3.9 GB | 3.3 GB |

GPU time per frame did not change (6.3 ms from the air, 8.2 ms at street level), nor did the cost at rest (about 64% of one core, 26% of the
GPU), which is mostly the app's own moving scenery. Files not in the disk cache add about 0.3 s. One switch of 13 took 12.9 s; the
wait was on `trees.bin`, cause not found. Averaged pictures of ten views (`air` to `fall`, six starts each) differ from the
old build by less than two runs of the old build differ from each other.

These runs read the unpacked files. With the packed ones of `data/ultra` the switch takes 6.2 to 6.4 s and 17 s of processor time, and the download
is 663 MB; memory is the same. Over a network the download decides: about a minute at 100 Mbit/s.

- Files are read in pieces and sent to the GPU as they arrive (`load.js`); nothing big stays in script memory. Photo levels that
  `lite` does not show are skipped with HTTP Range, or read past where the server has no Range.
- The land masks are BC7 now (`flat_sharp.bc7`, `flat_mid.bc7`, `masks()` in `w2_photo.py`). `wall_outer.rgba` is no longer read.
- Shadow maps are 16 bit and have no colour picture. The driver keeps memory that was freed, so short-lived targets must not be made.
- Shaders are built beside the files: `city.js` draws nothing with the `early` scene, three only hands its programs to the real materials.
  A material whose source or defines differ from its line there is built late again.
- Trees are sorted by 200 m squares first (`grid`, `sees`; `trees.test.mjs` checks the result equals testing each tree).
- Behind the dialog that loads Ultra the app's own scene moves at 10 frames a second and the bar steps every 250 ms (`stage.ts`). This
  took the switch from about 9 s to 6 s. The other presets switch as before.

## Open (2026-12-12)

1. Stutter, worst at street level. Cause not proven. Suspect: redrawing the near shadow map every 40 m.
2. Weight: 3.3 GB of GPU memory, of which the tree pictures take 0.4 and the shadow maps 0.3, and 663 MB to download.
3. Trees do not sway, water ripples stand still, and crabapples do not blossom.

What the app needs is in git (`data/ultra`). What that was made from is not: `cache/` (2.4 GB), `out/` (0.6 GB) and `web/data/` (2.2 GB) exist only
in the `city/` folder they were made in. Without them a change to the city means making everything again, and `make data` is untested from nothing.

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
