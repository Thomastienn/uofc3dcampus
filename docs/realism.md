# What it takes to look as real as bikenyc

Written 2026-12-25 against commit `6d44494fd`, and built the same day: see "What was built". The rest of this file is the research and the
plan as they stood before that, so its line numbers and its "today" are those of that commit. The example is
<https://bikenyc.netlify.app/>, a bike ride through Manhattan in a browser tab. "High" is our High graphics level. The Ultra level was left
out. The app starts at Very low, by the owner's choice, so a first visitor sees none of this until they pick High, or Auto on a computer.

## Short answer

**How they get the look.** Near the eye, nearly everything has a shape of its own. A pavement is separate slabs with joints and a stone
kerb. A tree is branches with leaves on them. A window is a hole in the wall with a sill. Where a surface does use a picture, its relief
(bumps and joints) matters and its colour hardly does: with the colour pictures of nearly all surfaces made flat, their streets still look
real. The clouds are photographs. A last pass gives the whole picture strong contrast and keeps the shade readable.

**How it runs in a browser.** They draw about as many triangles as we do, and a frame takes about as long: 24 to 29 ms on the same laptop,
ours 20 to 31 ms. They spend it better:

- Full detail ends 120 m from the eye.
- On most screens the city is drawn in about 1.1 million pixels, and each frame adds to the ones before it until the picture is sharp.
- The graphics card skips what is hidden.
- The tab builds the city itself from map facts: 14 MB for all of Manhattan, of which only the squares near the rider load. With pictures,
  models and sound, 50 MB load before the first view.

**What we are missing.** Not speed, and not bigger pictures. Our High holds up from the map view. At eye level nearly half of the picture is
ground, and there our squares and paths are a blurry aerial photo: no joints, no kerbs, and white patches where a lawn should be. Next come
contrast, clouds, and trees, which are closed balls.

Five small changes were tried on our own pages, and they already close part of the gap (left: today, right: trial). They are joints in the
paving, contrast set spot by spot, lawns that stay grass where the aerial photo is blue or pale, photographed clouds, and finer leaves. The
first three together cost at most 1.4 ms a frame on the laptop. The other two were not timed.

![Today and the trial, side by side](realism/trial.jpg)

From the top: a square, a road, a lawn beside a wall, a path, the map view. From the map only the contrast shows. Kerbs, branches and windows
that fit their frames are not in there. They are steps 2 to 4 and most of the work.

## What was built

All on High only, unless the row says otherwise. The step numbers are those of "What to do".

| Step | Built | Where (`viewer/`) | Differs from the plan |
| --- | --- | --- | --- |
| 0 | The `eye-*` views, and a script that times two builds in turns | `scripts/visual-cases.txt`, `scripts/frame-time.mjs` | A script of our own, as `city/` is off limits |
| 1.1, 2.3 to 2.5 | Slabs with joints that turn with each path, asphalt worn by traffic, mown lawns, all with relief near the eye | `src/life/nature/ground/` | Not one grid for the campus: each path and square has its own |
| 1.2 | Contrast spot by spot | `src/frame/contrast.ts` | Weaker where the picture is near white, or snow glows along a dark trunk |
| 1.3 | Lawns that stay grass beside walls | `src/life/nature/grass.ts` | |
| 1.4 | Clouds from a photographed sky, by the live share of cloud | `src/lighting/clouds.ts` | Low and Medium have them too |
| 1.6 to 1.8 | Shade under cars, sharp walls at a slant, the strips under the walls | `src/life/movers/`, `src/campus/` | |
| 2.2 | Raised kerbs with a sloping bank, and all that stands beside them | `src/map/ground/kerb/`, `bake/kerbs.ts` | The kerb and the edge of the lawn or path rise. The roads did not sink, so no other height had to change |
| 3 | Trees grown branch by branch at load, with bark and leaf sprays, near the eye | `src/map/ground/grown/` | Grown in the browser from each kind's measures, so no model grew |
| 4 | Windows by pane: each has its own tilt, sky, skyline and room | `src/life/light/windows/` | The panes are found in the models' own shapes, on every building at once |
| 5 | A picture that settles over frames and stays steady | `src/frame/steady.ts` | |
| 7 | Sharp shadows near the eye, softer the further the caster; softer light under cloud | `src/lighting/nearShadow.ts` | |
| new | Real blades of grass near the eye | `src/life/nature/blades/` | |
| new | Rain wets the ground: darker, with the sky in it and puddles | `src/life/nature/ground/wet.ts` | |
| 1.9 | Rooms that light up one by one at dusk and go out the same way at dawn | `src/life/light/windows/rooms.ts`, `src/life/light/night.ts` | Low and Medium have it too. No change in `city/` was needed |
| 2.6 | Sealed cracks and dug-up patches in the asphalt; cracked slabs, spills and old gum on the paving | `src/life/nature/ground/asphalt.ts`, `paving.ts` | Drawn in the shader, with no pictures. No dirt strip at the foot of walls |

**Left out.** Detail by distance for buildings (6) was not needed to stay in time.

**Known flaws.** What the panes mirror, the rooms behind them, when each lights up, and every crack, patch and stain are invented. Thin wires and railings thin out while the camera moves. In
Explore 3D the eye does not rise with a kerb's bank (up to 30 cm). Four bus stops stand 4 to 12 cm too low. Sports pitches have no blades.

**Memory.** On High the graphics memory in use grows from about 530 to 670 MB on a 1600 x 900 screen (measured, but for the last 11 MB, the
outlines of the paving, which are worked out). After a change from High to Low about 30 MB of that stays, a third of it the clouds, which Low
shows too. Pages with `?dev` hold far more, as they also draw every floor.

**Time.** All of it together, against `main` on the same laptop chip (Intel Iris Xe, 1600 x 900, `frame-time.mjs`, median of 5 rounds):

| View | Before, ms | After, ms |
| --- | --- | --- |
| Square | 27.7 | 29.0 |
| Path | 26.5 | 27.1 |
| Road | 23.7 | 26.4 |
| Crossing | 25.8 | 28.3 |
| Lawn | 23.6 | 26.6 |
| Glass wall | 24.0 | 26.6 |
| Tree | 30.2 | 31.3 |

The cracks, patches and stains (2.6) came later and are not in the table. They take less than 1 ms a frame more, within the spread between
rounds.

Low takes the same time as before (15 to 17 ms) and draws the same but for the clouds. Loading to Very low took 0.05 to 0.15 s longer in three
rounds, Low no longer than before. While walking, about one frame in 20 takes 5 to 7 ms more, when the shadows near the eye are drawn anew.
No phone was used, and nobody has yet compared the result with photos of the places.

## What we are missing

Largest first. "Tried" means tested on our own pages (see "What was tried"). The place of the other rows is a judgement.

| | Today | Tried | Step |
| --- | --- | --- | --- |
| Ground with joints, kerbs and edges | Squares and paths are one blurry fill from the aerial photo | joints yes, kerbs no | 1.1, 2 |
| Lawns that are grass up to the wall | White or blue patches where the photo shows a building | yes | 1.3 |
| Strong contrast with readable shade | A softer curve for the whole picture, so it looks hazy | yes | 1.2 |
| Real clouds | 26 soft painted spots | yes | 1.4 |
| Trees with branches and bark | A closed ball with leaves drawn on it, on a dark flat-sided post | no | 3 |
| Windows that match their panes | Reflections cut on a grid that ignores the frames | no | 4 |
| Things that stand on the ground | Moving cars have no shade under them, so they float | no | 1.6 |
| Smooth leaves and shadow edges | No memory from frame to frame | no | 5 |
| Detail that depends on distance | Every building is one version, near or far | no | 6 |
| Light that differs from place to place | The same sky light everywhere | yes, small gain | 7 |

## What to do

Sizes: **S** one or two files. **M** one module with tests. **L** several modules or a bake step. **XL** many files and models.

Rules for every step:

- **High only**, unless the step says otherwise. Very low must not get slower. Some code serves all levels, so a change there needs a switch
  for High, or a look at Low and Medium too: the lawns and paving (`viewer/src/life/nature/grass.ts:53`), the sky (`viewer/src/stage.ts:84-85`),
  the leaves, the wall pictures and the strips under the walls. The ground's heights are one file for every level, Very low included.
- **Pictures** before and after, at the views of step 0.
- **Time**: switch the change on and off in turns on one loaded page and compare the medians. Two loads of the same view differ by up to
  5 ms. No step may cost more than 3 ms on the Iris Xe without a saving to pay for it. `docs/agent-testing.md` ("Frame times") names the
  script to extend, `city/web/app_cmp.mjs`. It lives in `city/`, so ask first (decision 4). It draws on the NVIDIA card unless `GPU=intel` is
  set, and `shot.sh` does unless `ANGLE=gl-egl` is.
- **Not with `?dev`** as it is: it also draws the floors under every building (`viewer/src/campus/selection/shown.ts:71`), which adds up to
  about 7 ms and five times the draw calls. Hide those groups first, as `app_cmp.mjs` does.
- **Memory**: `viewer/src/budget.test.ts` allows 50 MB of download, 350 MB of graphics memory and 2,000 draw calls. It counts 33, 265 and
  1,240 today. It takes the files in `data/models` for phone downloads, except `_surroundings/` and the lighter copies, so a file for High
  only needs the same exception. It never counts the aerial photos (7 MB to download, 164 MB in memory). So High already takes about 430 MB,
  and no test warns when that grows.
- **Pictures per material**: WebGL2 promises only 16. `facade_trim` reads 15, library roofs 12 and the ground 12. Merge some before adding.
- The baked maps in `data/ultra` lie 33 m off our coordinates. The correction is in `models/_surroundings/build.py:24`.

### 0. Test views (S, first)

Add each of these twice to `viewer/scripts/visual-cases.txt`, under two names (`eye-plaza-jul`, `eye-plaza-jan`), because `shot.sh` names the
picture after the view:

- July: `?shot&quality=high&off=labels&time=13:00&date=07-15&weather=20#cam=...`
- January, low sun and snow: `?shot&quality=high&off=labels&time=16:00&date=01-13#cam=...`. Leave `weather` out, or the snow does not show.

| Name | `#cam=` | Shows |
| --- | --- | --- |
| eye-plaza | `-57.7,82,12,8,300` | a square, benches, spruces |
| eye-path | `56,-46,12,8,60` | a path through a lawn |
| eye-road | `-58,-394.5,12,8,255` | road, verges, moving cars |
| eye-crossing | `-375.1,-73.9,12,8,45` | paint, a ramp, a building front |
| eye-lawn | `-210.5,-295.4,11,9,220` | the blue lawn beside a wall |
| eye-glass | `348,168.9,12,8,45` | a glass wall, a white lawn beside it |
| eye-tree | `-114,103.9,12,8,60` | a trunk up close, lower crowns |

A link cannot look up, because the camera stops 5 degrees above level (`viewer/src/stage.ts:104`). For a crown from below, look up by hand in
Explore 3D. Compare each view with a real photo of the place. Do not commit photos we have no licence for.

### 1. Small steps

The first five were tried and worked. The code of 1.1 to 1.3 is at the end ("Trial code").

1. **Joints in the paving (S).** Draw them in the paving branch of `viewer/src/life/nature/grass.ts:117-131`, after the aerial is mixed in
   (line 128), or it hides them. Slabs of 1.5 m, joints about 15 mm wide and 45 % darker, slab tones of ±4.5 %, one group of 2 x 3 slabs in 20
   a fifth darker, all fading out from 60 to 160 m. That branch also holds roads, car parks, gravel, the running track and paint, so pick
   the fills by colour: squares, plain paths and paving stones. Of 2,513 mapped footways, 1,007 are `concrete`, 229 `paving_stones`, 665
   untagged (drawn like concrete) and 538 `asphalt` (`data/osm_ground.json`). Asphalt paths get no joints. They have a colour of their own, `TAR`
   (`viewer/src/map/ground/outdoor.ts:239`); the word `asphalt` in that branch means roads and car parks only.
   Soften the aerial there too, so it gives only the broad colour. That takes the smears off squares. Narrow paths turn greyer, so look at
   them.
   The branch is off on Very low, where Explore 3D draws joints of its own (`viewer/src/lighting/look.ts:23-39`). Keep those there and switch
   them off where the new ones draw, or two grids show.
   One straight grid for the whole campus is the small step. A grid that turns with each path is a later one (M to L): the direction has to
   pass through `geometry.ts`, `bin.ts`, `mesh.ts` (all in `viewer/src`), `map/ground/terrain.ts` (`drape()`), `map/ground/paint/coat.ts`,
   `viewer/bake/bake.ts` and the warm-up shape in `stage.ts:232`, and the pieces of a path overlap at every bend (`ribbon()` in
   `viewer/src/map/ground/osmGround.ts:117`).
2. **Contrast, spot by spot (S).** In High's last pass (`layer()` in `viewer/src/post.ts:52`), divide each pixel's brightness by the average
   around it, raise the result to the power 0.3 and multiply the pixel by that. At 0.5 the roofs get a bright halo. A plain curve of the same
   strength is no substitute: it burnt out pale paving, water and clouds.
   The average comes from smaller copies of the picture (mip levels). There are none today, so ask three.js for them on both `shot`s and on
   `sum`. The trial read level 5 at nine spots, up to 9 % of the picture's height away. That fits 900 rows of pixels. Take one level more
   each time the rows double, and take the spots from the picture's shape, because phones are not 16:9.
   Do it in `show` only, or a resting picture gets it twice. Do it only where the frame also gets contact shading (`withAo` in `render()`,
   `shaded()` in `refine()`): Medium, rooms and the flat 2D map pass through `show` only now and then, and would blink. Check routes and the
   map modes against it.
3. **Lawns that stay lawns (S).** The aerial was not taken straight from above, so on the ground beside a building it shows the roof's edge or
   the wall. High lays that over the lawn: white or blue grass in about 10 of 15 views beside a wall. Verges along roads are pale for another
   reason, the photo itself. In the lawn branch (`grass.ts:85-101`), use the painted lawn near the eye wherever the photo is bright blue or
   pale. The trial removed nearly all patches. Leave dark blue alone: that is the photo's own shade, and `cfUnshade()`
   (`viewer/src/life/light/grade.ts:27`) already turns it green. An earlier rule without this exception turned good grass brown.
   The rule also paints grass where the photo is right and the map wrong, such as gravel or new paving. So check some places against a street
   photo.
   The exact way is a mask of the ground that each building hides: `scripts/fit_roof_lean.py` already measures how far roofs lean per metre
   of height.
4. **Real clouds (M).** In `cloudySky()` (`viewer/src/lighting/sky.ts:52`), lay a mask from a photographed sky over our own gradient, in
   place of the 26 painted puffs. The mask says how white each spot of the photo is against the blue of its row, with its brightness lifted.
   The photo's own colours gave dark storm clouds. Source: Poly Haven `kloofendal_48d_partly_cloudy_puresky`, CC0. The mask is 160 to 260 KB.
   The sky is painted once at the start (`stage.ts:84`), before a photo or the weather is in, and its canvas is emptied after the upload
   (`sky.ts:95`). So keep the canvas and paint it again when the photo arrives and when the cloud cover changes, or hand the mask and the cover
   to `viewer/src/life/light/skyDome.ts`. `cloudShadows.ts:18` beside it already has the live share of cloud. The trial used 4096 x 2048
   pixels, which takes 32 MB of graphics memory against 2 MB today. Low and Medium share this sky.
5. **Finer leaves on the crown (S).** `lifeHull()` in `viewer/src/map/ground/instancing/foliage.ts:181`: `vec2(0.17, 0.34)` to about
   `vec2(0.45, 0.9)`. They are 15 to 24 cm long today.
6. **Shade under moving cars (S).** They have no shadow at all (`viewer/src/life/movers/movers.ts:52`). One soft dark patch each, reaching
   1.7 m past the car on every side. Place them like the lamp pools in `viewer/src/life/movers/cars/glow.ts`, but in a mesh of their own with
   normal blending that stays on by day: the pools only add light and are hidden by day (lines 36 and 109).
7. **Sharp walls at a slant (S).** Set `anisotropy` to 8 on the wall pictures (`viewer/src/campus/exteriors/modelLook.ts:62-73`) before their first
   upload, so it is one value for every level. Today it is 1. Pictures read through `lifeTex()` (`viewer/src/life/glsl.ts`) ignore it.
8. **The strips under the walls (S, a bug).** `viewer/src/campus/exteriors/footings.ts:11` never goes through `prep()`, so they miss our haze, snow and
   lamp light. Call it in `viewer/src/campus/exterior.ts:189-190`, where the strips join their building. `footings.ts` cannot import it, or
   its own test stops loading.
9. **Windows that light up one by one at dusk (S, needs a yes).** Today all do so together (`viewer/src/life/light/night.ts:50-55`). The rooms
   behind them come from `city/`.

### 2. Ground with edges (L)

1. **A flat kerb first** (M, not tried). A pale strip 0.15 m wide along each road, with a dark line on the road's side. It changes no heights:
   paths already lie 4 cm above roads. `offset()` and `runs()` in `viewer/src/map/ground/snowbanks.ts` walk both sides of a road and can be
   reused. Its gaps are made for snow: it stops 2.5 m before every corner and skips pieces under 4 m, and a kerb must go round the corner.
   Bake the kerb in squares of about 300 m, because the ground file rounds positions to 2 to 6 cm and would make a strip this narrow crooked.
   Add its colours to the paint colours (`TONES` in `viewer/src/map/ground/paint/paint.ts:12`). Every other pale fill gets three quarters of the
   aerial laid over it on High, even at your feet, and the kerb would hardly show.
2. **Then a real one, 12 cm high** (L). Paths must keep meeting the doors at -5 cm, so roads sink to -17 cm. In the way
   (`viewer/src/map/ground/osmGround.ts:20-33`):
   - Where two shapes overlap, the higher one covers the lower. Car parks (-15), squares (-13) and platforms (-11) would cover the roads, so
     cut them along the roads (`clipper2-ts` is installed). Lawns (-25) would lie below the road, so cut and raise them too.
   - All roads share one height in `MAP_KINDS`, read by paint, moving cars, their lamps and snow banks, and copied for the rails
     (`viewer/src/map/ground/rail/line.ts:20`). So one street cannot sink alone: change the number, then judge by one street.
   - The small map and the tree placing tell the kinds apart by height (`viewer/src/explore/minimap.ts:236`, `osmGround.ts:266` and `273`), and
     -17 is the water's. Every kind needs a height of its own in whole centimetres, and none may go under the bare land at -30.
   - The strips under the walls are baked from the lawn's height, so bake them again. Some models copy a height and must be built again too.
     The statues (`models/_tools/mktiers.py:54`), the signs (`models/STR_SIGNS/signparts.py:255`) and `models/STR_OUTDOOR_W/owgeo.py:19` copy
     the lawn's. The bus station (`models/STR_BRENTWOOD_BUS/build.py:32`) copies the road's, and the seven sports models
     (`models/_sports/sportkit.py:36`) copy the pitch's.
   - Pitches (-21) and the running track (-19) lie on lawns, so they must rise with them, or the raised lawn covers them.
   - About 70 paths on the main campus, and about 220 on the whole map, cross a road without being marked as a crossing. They would lie across
     it as a slab.
   - Routes need nothing: they are drawn half a metre up.
3. **Asphalt near the eye** (M). Its grain is coarse and pale up close. Give it a real asphalt layer with relief, tinted by today's colour,
   gone by 30 m.
4. **Worn paint** (S). Lines wear off the high grains of the asphalt first.
5. **Lawn edges** (S). Longer grass where a lawn meets a path. On a slope, the edge of a path can look like a saw (see
   `#cam=182.1,116.6,11,9,40`).
6. **Marks** (L, needs a yes, see below). Cracks, patches, stains and a dirt strip at the foot of walls, scattered with a fixed seed. They
   have about 23 such pictures.

### 3. Trees with branches (XL)

Finer leaves helped a little and leaf photos did not, because the crown is still a closed ball. Near the eye it has to go.

1. `models/_trees` (`broadleaf.py`, `conifers.py`, `crowns.py`) has to write each kind's branches and the places of its leaf sprays. Today it
   draws a trunk and limbs under a closed crown of clumps.
2. A round trunk with bark.
3. A sheet of leaf sprays from free leaf scans or Blender renders, in cells of 512 px, near neutral in colour so the seasons still work.
4. Up to three levels with branches in `foliage.ts`, ending at 20, 45 and 100 m, in place of today's best crown. Beyond that today's steps
   stay (260 and 420 m, `TREE_UNTIL` in `viewer/src/map/ground/dressing.ts:25`). The steps are named after the graphics levels
   (`tierBatch.ts:6-9` and `CROWN` in `foliage.ts:10`), so the new ones need names of their own. Theirs end at 19, 44 and 85 m. In the
   nearest, a twig stops where it gets thinner than 8 mm, and none is drawn thinner than 1 cm.
5. Light through the leaves, added at `lights_fragment_end` (later is too late: our film curve has run). Theirs is the sunlight on the leaf / pi
   x leaf colour x (0.42 + 1.1 x the leaf's brightness) x (0.4 x back + 0.3 x forward cubed). Back is `clamp(0.4 - 0.6 * N.L)`. Forward is how
   directly you look at the sun. Multiply it by `cfSunK` too, because `viewer/src/life/light/grade.ts:54` has scaled the sun by then, and take
   out the 1.3 in `viewer/src/life/nature/trees.ts:149`, which stands in for this light today.

Do one kind first (`green_ash`) and stop if it does not look better from below, from the street and from above. Judge it on still pictures:
until steps 5 and 6.2 are in, fine leaves shimmer in motion and a tree with branches turns into a ball at once.

### 4. Windows that match their panes (L for three buildings, XL for all)

Our glass is cut into cells of 1.5 x 3.8 m that ignore the real panes (`viewer/src/life/light/glass.ts:45-61`), so reflections break in the
middle of a pane.

1. **First (S):** measure that grid from each building's own origin, as `night.ts:20-26` does. The origin is the middle of the footprint at the
   ground floor, so the floors line up where a storey is 3.8 m high. The panes still will not line up sideways.
2. **Tell the glass its pane** (an idea, not tried). When `models/_tools/archkit.py` exports a building, give every separate piece of glass
   its place and size in two extra UV sets beside `UVMap`, the one `set_uvs()` writes. Doing it there also catches the glass that buildings
   draw themselves: `punched()` and `curtain()` in `archgeo.py` draw only 31 % of the wall glass on TFDL, 45 % on MSC and 80 % on AB.
   But a piece is not a pane yet. `curtain()` makes one sheet per wall, `punched()` one per opening however wide, and buildings draw long sheets
   of their own. With only `curtain()` cut, half of all wall glass stays in pieces wider than 3 m. So cut every sheet at its bars first.
3. **Draw by pane.** `glass.ts` reads those sets for its reflections, and draws a frame and a false depth only where the model has none.
   `punched()` already sets the glass 15 cm back, and `curtain()` already has bars 12 cm deep. Buildings not rebuilt yet keep today's grid.
4. **Rooms by day**, from the `rooms()` that draws them at night (in `city/`, needs a yes). `glass.ts:57` already draws faint blinds in one cell
   in seven by day. Take that out then, or there are two sets of blinds.

Prove it on TFDL, MSC and AB, then rebuild the rest. It can save some triangles: the bars of the two helpers are about 75,000 of the 914,661
in all 131 outdoor models (8 %).

### 5. A steady picture (XL)

A resting picture never gets smoother outdoors on High, because moving scenery is on by default (`viewer/src/stage.ts:261`; read in the code,
not checked on screen). Walls and rails do get four samples a pixel (`stage.ts:52`), but only on screens with a pixel ratio under 2, and only if
the page was loaded on High. Leaves and shadow edges stay rough.

Add temporal anti-aliasing: shift each frame by under a pixel and blend it into the last ones. Their phone version is one pass and enough:
16 offsets, up to 28 frames at rest and 5 in motion, old colours held to the range of the 3 x 3 new pixels round them. What it touches here:

- Contact shading (`stale` in `viewer/src/post.ts:128`) and culling (`viewer/src/unchanged.ts:43-47`) compare the camera with the last frame's.
  Give both the unshifted camera, and undo the shift after each frame.
- It needs its own copy of the depth. The one in `post.ts` holds no leaves, lines or moving cars.
- It has to replace `viewer/src/softMoves.ts`, which already draws half the pixels while the camera moves on a slow chip.
- Routes, the location dot and marks must be drawn after it. Today they are part of the scene and would smear.

The main risk is trails behind cars and swaying leaves, so keep today's path behind a switch.

Then draw fewer pixels and let it rebuild the rest. With 1.1 million pixels in place of our 1.44 million, this laptop saves only 2 to 3 ms at
1600 x 900 (calculated). On a sharp screen, where High draws up to four times the pixels, it saves far more.

### 6. Room for detail (L)

All buildings together cost 2 to 5 ms today, so this waits until near ones get richer.

1. **Distance levels for buildings.** Every building shows one version at any distance (`viewer/src/campus/exterior.ts`). Lighter ones (`_md`,
   `_lo`) exist for all 131 models, 77 of them buildings. Theirs switch by distance: at 120 and 640 m, with 28 m of slack. Here distance alone
   would spoil the map view, where every building is over 120 m away and `_md` lacks the rooftop units on 11 of them. So switch by size on
   screen, keep the full version until a building is small there, and compare the map view before and after. In the way:
   - `STR_SIGNS`, `STR_DECALS` and `STR_OUTDOOR_W` each cover most of the campus. Leave them out, or signs beside you lose their letters.
   - 16 models lack some of the full model's materials in `_md`, and 86 in `_lo`. On a change those parts have no counterpart and must be
     hidden. With all levels loaded, High downloads 11.5 MB more and holds about 58 MB more.
   - `show()` and `triangles()` in `exterior.ts` and line 93 of `budget.test.ts` expect one version per building.
2. **Fades.** Trees and cars change level at once (`viewer/src/map/ground/instancing/tierBatch.ts`). Cross them over 0.7 s with a dither,
   after step 5, or the dither shows as grain.
3. **Smaller aerial in memory.** It takes about 164 MB on High. Compressed (KTX2) it takes about 41 MB (calculated), but the download grows
   and no encoder is installed yet.

### 7. Light (L)

1. **Contact shading only in shade** (M). Today it also darkens sunlit ground and route lines (`viewer/src/post.ts:57`). That pass sees only
   the finished colour, so `grade.ts` must first write each pixel's share of sunlight, for example into the picture's unused alpha.
2. **One print at the end.** Keep light in half-float and turn it into screen colours once. Today each material does it for itself
   (`viewer/src/life/light/grade.ts:62`), which rules out a real glow round lamps. Routes, floor plans, signs, map modes and the sky are painted
   in final colours, so draw them after it or leave their pixels alone.
3. **Sky light by place.** The baked map in `data/ultra` has the shade of summer trees in it: the ground at a trunk gets about a quarter to a
   third of an open sky's light, open ground about 80 to 90 %. In the trial the ground under trees turned black. It needs a new bake without
   trees, with the script in `city/` (needs a yes) or one of our own. It weighs 38 MB. Cut to the campus it is about 2 MB.
4. **A sharper shadow square near the walker.** Ours has 6.3 cm per texel there, theirs 0.9 cm.
5. **Wet ground** when it rains. Today only the falling rain is drawn.

### Later, if ever

- **Photographed walls.** Theirs gained almost nothing from colour. Ours got scanned colour, relief and roughness on the concrete at once, and
  gained almost nothing either. Relief mattered only on their brick and cobbles, and our brick has it already.
- **Real buildings in the glass.** `data/ultra` already holds heights in 1 m cells and wall colours in 4 m cells.
- **WebGPU.** About 30 files edit three.js shaders as text and would need rewriting. Nothing above needs it.

## How they do it

From reading their shipped code (three.js r186, WebGPU with a WebGL2 fallback):

- **Ground.** Within 120 m every pavement slab is its own polygon, 1.52 m wide, with its own tone and a slight tilt. Kerbs are stones with
  gaps. 82 small pictures lie on top. About 23 are cracks, patches, stains and dirt. The rest are covers and drains, road paint, litter,
  posters and graffiti.
- **Surfaces.** 60 pictures for walls, roofs, ground, bark and cloth, nearly all from free scans (ambientCG, Poly Haven). Each has a relief
  sheet that also holds the joints. The colour is stored as "colour divided by its mean", so one picture serves two or three colours. Brick
  has six. One noise picture, read at 4 m and 14 m, adds blotches, streaks and dirt.
- **Windows.** Within 120 m and up to about 12 m above the street, each is a hole in the wall with sides, a sill and often a lintel. Below
  3.4 m the frame and bars are real too. All others are one flat rectangle that carries its own size, and the shader draws frame, bars and
  depth. Blinds and the room behind always come from the shader.
- **Trees.** 20 shapes stored as branches plus places for leaf sprays. Three levels of detail, then a picture card.
- **Sky.** Computed from air physics, then graded by hand, with three photographed cloud pictures of 95 KB in all.
- **Light.** Kept in real units and turned into screen colours once, at the end. There, dark places are lifted, bright ones held back, and
  contrast raised to the power 1.53. A worker measures how much sky each spot sees.
- **Steady picture.** Each frame adds to the ones before it, up to 90 of them.
- **Pixels.** About 1.1 million on most screens, but never under half the width and height: a 4K screen without scaling gets 2.1 million.
  Their Film setting has no limit.
- **Speed.** Tiles of 128 m in three rings (120 m, 640 m, beyond), built by up to six workers and faded over 0.7 s. The graphics card drops
  what is hidden.

None of the look needs WebGPU. The culling on the graphics card does.

How the work was run, by the author's own account: more than 100 agents, one tiny job each ("one agent did only the trees"). The agents built
their own tester, a robot cyclist that looked for places to get stuck. A pair with only "make it faster" cut the wait from 48 s to under
20 s. Cost and time were not published. Their build also ships about 1,000 named camera spots and a link that opens any of them.

## What was measured

Both pages on the laptop's own graphics chip (Intel Iris Xe) at 1600 x 900, their "high" against our High:

| | bikenyc | ours |
| --- | --- | --- |
| Time per frame | 24 to 29 ms (three spots) | 20 to 31 ms (eight spots) |
| Pixels drawn | 1.1 million | 1.44 million |
| Triangles drawn | 1.1 to 3.4 million | 1.3 to 2.5 million |
| Draw calls | 51 to 127 | 145 to 304 |
| Download | 50 MB before the first view (phone: 21 MB) | about 45 MB with every building opened, plus the program |

Read these as rough: one run each. Their time includes moving people and cars, ours only the drawing. Both leave out the wait for the next
screen refresh. Theirs ran on WebGPU. Their WebGL2 fallback was not measured.

Where our time goes, by hiding one part at a time in five views of 17 to 27 ms, without the floors of `?dev`:

| Ground | Trees | Buildings | Contact shading | New shadow map |
| --- | --- | --- | --- | --- |
| 2 to 5 ms | 1 to 5 ms | 2 to 5 ms | 3 to 4 ms | 3 to 5 ms, only when it is redrawn |

About half of a frame depends on the number of pixels.

What the trials add, each switched on and off in one loaded page, in six views and two runs: joints up to 1.0 ms, contrast up to 0.9 ms, lawns
up to 1.2 ms, all three together -0.2 to 1.4 ms. So most of it is within the noise.

What fills our picture, from 36 random points on campus paths with a level gaze, and 14 map views from 150 m:

| | Ground | Walls and roofs | Trees | Sky | Glass |
| --- | --- | --- | --- | --- | --- |
| Eye level | 46 % | 18 % | 14 % | 9 % | 7 % |
| Map, 150 m | 49 % | 35 % | 9 % | 0 % | 4 % |

## What was tried

Each trial changed a page inside the browser only. Nothing was committed.

| Trial | Result |
| --- | --- |
| Theirs: the colour pictures of nearly all surfaces made one flat tone each, brick and cobbles included | Still looks real. Only the colour grain near the feet is gone |
| Theirs: the relief made flat too | **Brick and cobbles near the eye lose their joints and look computer-made.** From about 30 m the city still looks real |
| Theirs: contrast without its plain curve | Flat and grey |
| Theirs: contrast without its spot-by-spot part | Harsh: shade goes dark, bright spots burn out |
| Theirs: the same sky light everywhere | Looks nearly the same in three sunny views |
| Theirs at "low": no contact shading or motion blur, shorter distances, smaller shadow maps | Looks nearly the same |
| Ours: joints, each slab its own tone, the aerial softened | **The largest change of all**, for about 12 lines of shader |
| Ours: painted lawn where the photo is bright blue or pale | **Clear win** beside walls and along roads, for 5 lines |
| Ours: contrast spot by spot, power 0.3 | **Clear win in every view, the map included** |
| Ours: a plain curve of the same strength | Pale paving, water and clouds burn out, the sky turns cyan |
| Ours: photographed clouds over our own sky colours | **Clear win**, for one picture |
| Ours: leaves on the crown 2.6 times smaller | Small win, one line |
| Ours: leaf photos on the crown, and light through the leaves | Almost nothing. The crown is still a closed ball |
| Ours: photographed concrete on the walls, with its relief and roughness | Almost nothing, from 5 to 50 m. One wall looked worse |
| Ours: less sky light everywhere (`OPEN` 0.9 to 0.55) | Barely visible |
| Ours: High reads the baked sky light that Ultra uses | Small gain on walls. Shade under trees turns black |

The lesson for the order: **joints, lawns, contrast and clouds first, because each was a clear win for little code. Then the shapes (kerbs,
branches, windows): their look rests on them close up, but they were not tried on our pages. Light by place and photo colours come late.**

## Not worth copying

- Crowds: we draw no people on purpose.
- Random house fronts, tile streaming and a 50 MB first load: our campus is one known place.
- Culling on the graphics card: sorting out 8,000 of our trees and cars takes 0.13 ms.
- Motion blur, film grain and an exposure that drifts: a map must keep its colours.
- Moss, rust, and paint chipping off walls and metal: wrong for a kept campus. Worn road lines (step 2.4) are another matter.

We are level or ahead on fallen leaves, snow, seasons, live weather, the mountain skyline and everything indoors.

## Decisions for the owner

1. **Who sees it?** Decided 2026-12-25: graphics keep starting at Very low for everyone.
2. **How much may the ground guess?** `PRODUCT.md` allows guesses that do not change where someone goes. Joint spacing seems fine by that
   rule. Cracks and stains would be made up, so they need a yes. Decided 2026-12-25: yes, they are only there for the look.
3. **Eye level or map first?** This plan serves eye level (Explore 3D and close views). From the map view only the contrast helped.
4. **May steps 1.9, 4.4 and 7.3 change things in `city/`, and may the timing script there (`city/web/app_cmp.mjs`) be extended for all
   steps?** The app already uses that folder's room and lamp code (`viewer/src/life/light/night.ts:4`), but the folder is off limits for now.

## How to run it

1. Step 0, so every later step has its "before".
2. Steps 1.1 to 1.8 side by side, one small job per agent, each with one view to work on and one check. The pictures at all views of step 0
   still come before the merge. Give 1.1 and 1.3 to the same agent: both edit `grass.ts`. Step 1.9 waits for a yes.
3. The flat kerb (2.1), one tree (3) and three buildings (4). Stop each there if the pictures do not improve.
4. The rest, in the order of what the pictures still lack.

Two things worth copying from how they worked: a tester that walks the campus paths and photographs what looks wrong, and one agent that does
nothing but speed.

## How this was checked, and what was not

- Their shipped code was read, not their source. Six agents read it and ours, one part each, and eight more tried to refute the findings and
  this file. What they refuted was measured again or corrected.
- The trials were judged by eye on 2 to 15 views each, ours in July at 13:00 (wall photos in September at 10:30). No phone was used.
- Two of the checkers, from code alone, rank sky light by place much higher than this plan does. The two trials of it did not bear that out.
- Sizes and costs of steps not yet built are estimates.

Sources: [bikenyc](https://bikenyc.netlify.app/) and its credits page;
[teardown by Satyajit](https://ai.satyajit.si/articles/bike-around-nyc);
[Inven Global on the author's thread](https://www.invenglobal.com/articles/30341/100-claude-opus-56-agents-rebuild-manhattan-and-you-can-bike-through-it).
Clouds in the picture: Poly Haven, Greg Zaal and Jarod Guest, CC0.

## Trial code

What the trials changed. These blocks were run as they stand, on High, on the Intel chip and on the NVIDIA card, with the same picture. Still
missing: the switch for High, the checks for Low and Medium, and for 1.2 the mip levels on `sum`, the limit to `show` and to frames with
contact shading, and the level and spots worked out from the picture's size.

**1.1 Joints**, in `grass.ts` before the grain line 131. `p` is `vLifeW.xz`:

```glsl
// squares, plain concrete paths 0xf7f5f0 and paving stones 0xe4d8c6, as linear colours
float slab = max(lifeIsPlaza(lifeBase), max(step(distance(lifeBase, vec3(0.9301, 0.9131, 0.8714)), 0.01),
  step(distance(lifeBase, vec3(0.7758, 0.6867, 0.5647)), 0.01)));
if (slab > 0.5) {
  float pK = 1.0 - smoothstep(60.0, 160.0, distance(cameraPosition, vLifeW));
  vec2 uv = p / 1.5, seam = abs(fract(uv + 0.5) - 0.5), aa = max(vec2(0.001), fwidth(uv));
  vec2 ln = 1.0 - smoothstep(vec2(0.004), vec2(0.007) + aa, seam);
  float joint = max(ln.x, ln.y) * (1.0 - smoothstep(0.04, 0.3, max(aa.x, aa.y)));
  float h = lifeTileHash(floor(uv)), h2 = lifeTileHash(floor(uv / vec2(2.0, 3.0)) + 31.0);
  float tone = (1.0 + 0.09 * (h - 0.5)) * (h2 > 0.95 ? 0.8 : h2 < 0.04 ? 1.07 : 1.0);
  diffuseColor.rgb *= mix(1.0, tone * (1.0 - 0.45 * joint), pK);
}
```

The softer aerial, in place of line 127, with `pK` worked out as above:

```glsl
vec2 coreUv = (p - cfSatCoreBounds.xy) / cfSatCoreBounds.zw;
vec3 soft = textureLod(cfSatCore, coreUv, 4.0).rgb; // level 4 itself: texture2D(..., 4.0) stays sharp near the eye on NVIDIA
// cfSatEdge: the sharp photo ends at the campus edge
vec3 satC = cfSatSeason(mix(cfSatSample(p, satUv), soft, 0.8 * pK * cfSatCoreOn * cfSatEdge(coreUv)), lifeGreen);
```

**1.2 Contrast**, in place of the last line of the shader in `layer()`. The `shot` targets get `generateMipmaps: true` and
`minFilter: THREE.LinearMipmapLinearFilter`:

```glsl
vec3 c = texture2D(map, vUv).rgb * mix(vec3(1.0), texture2D(ao, vUv).rgb, shade);
const vec3 W = vec3(0.2126, 0.7152, 0.0722);
float b = dot(textureLod(map, vUv, 5.0).rgb, W);
for (int i = 0; i < 8; i++) {
  float a = float(i) * 0.7854;
  b += dot(textureLod(map, vUv + vec2(cos(a) * 0.5625, sin(a)) * (i % 2 == 0 ? 0.045 : 0.09), 5.0).rgb, W); // 0.5625: 9 / 16
}
c *= pow(clamp((dot(c, W) + 0.02) / (b / 9.0 + 0.02), 0.45, 1.8), 0.3);
gl_FragColor = vec4(min(c, 1.0), weight);
```

**1.3 Lawns**, in `grass.ts`. Line 85 becomes `if ((satK < 0.999 || near > 0.0) && !snowFull) {`, so the painted lawn is there to use.
Line 101 becomes:

```glsl
float bg = cfSatRaw.b / max(cfSatRaw.g, 1e-3), rg = cfSatRaw.r / max(cfSatRaw.g, 1e-3), light = dot(cfSatRaw, vec3(0.2126, 0.7152, 0.0722));
float blue = smoothstep(0.82, 0.97, bg) * smoothstep(0.1, 0.24, light); // dark blue is the photo's shade, which cfUnshade() turns green
float pale = smoothstep(0.7, 0.85, rg) * smoothstep(0.6, 0.8, bg);
satK *= 1.0 - near * max(blue, pale);
c = mix(c * 0.7 * clamp(light / 0.15, 0.3, 1.0), satC, satK); // 0.7: as dark as the photo's lawns; the clamp keeps its shade
```
