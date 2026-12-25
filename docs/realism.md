# What it takes to look as real as bikenyc

Written 2026-12-25 against commit `4fa17bc60`. This is a plan: it changes no app code. The example is <https://bikenyc.netlify.app/>, a
bike ride through Manhattan in a browser tab. "High" is our High graphics level. The Ultra level was left out.

## Short answer

**How they get the look.** Everything near the eye has a shape of its own. A pavement is separate slabs with joints and a stone kerb. A tree
is branches with leaves on them. A window knows where its panes are. The clouds are photographs. A last pass then sets the contrast spot by
spot, so shade stays readable and edges stay crisp.

**How it runs in a browser.** They draw little and spend it near the eye. A frame has at most 1.1 million pixels on any screen, and each frame
adds to the ones before it. Full detail ends at 120 m. The graphics card skips what is hidden. The city is built inside the tab from 50 MB of
data. It is not fast: on the same laptop a frame takes them 33 to 50 ms and us 20 to 31 ms.

**What we are missing.** Not speed, triangles or larger pictures. Our High holds up from the map view and falls apart at eye level, where half
of the picture is ground with nothing drawn on it. We draw a frame faster than they do, so there is some room to spend there.

Four small changes already show the way (left: today, right: trial). They are paving joints, photographed clouds, smaller leaves and local
contrast. Their cost on the laptop was too small to measure, about 1 ms at most for the contrast.

![Today and the trial, side by side](realism/trial.jpg)

The bottom pair is the map view. Only the contrast shows there.

## What we are missing

Largest first, by what the trials and the picture shares below say:

| | Today | Step |
| --- | --- | --- |
| Ground with joints, kerbs and edges | One blurry fill from the aerial photo | 1, 2 |
| Contrast set spot by spot | One curve for the whole picture, so it looks hazy | 1 |
| Real clouds | 26 soft painted spots | 1 |
| Trees with branches | A closed ball with leaves drawn on it | 3 |
| Windows that match their panes | Reflections cut on a grid that ignores the frames | 4 |
| Things that stand on the ground | Moving cars have no shadow | 1 |
| Smooth leaves and thin lines | No memory from frame to frame | 5 |
| Detail that depends on distance | Every building is one version, near or far | 6 |
| Light that differs from place to place | The same sky light everywhere | 7 |

## What to do

Sizes: **S** one or two files. **M** one module with tests. **L** several modules or a bake step. **XL** many files and models.

Rules for every step:

- High only, unless the step says otherwise. Very low must not get slower.
- Take pictures before and after at the views of step 0, and the frame time at each. No step may cost more than 3 ms on the Iris Xe without
  a saving to pay for it.
- Do not time with `?dev` as it is: it also draws the floors under every building (`viewer/src/campus/selection/shown.ts:71`). That adds up to
  about 7 ms and five times the draw calls. Hide those groups first.
- Stay inside `viewer/src/budget.test.ts`: 33 of 50 MB download, 265 of 350 MB graphics memory, 1,240 of 2,000 draw calls by its own estimate.
  It counts every file in `data/models` as a phone download, so files for High only go elsewhere.
- WebGL2 promises only 16 pictures per material. `facade_trim` reads 15, library roofs 12 and the ground 11. Merge some before adding one.
- The baked maps in `data/ultra` lie 33 m off our coordinates. The correction is in `models/_surroundings/build.py:24`.

### 0. Test views (S, first)

Add these to `viewer/scripts/visual-cases.txt`, at eye height, `quality=high`, one noon in July and one low sun in January:

| Name | `#cam=` | Shows |
| --- | --- | --- |
| eye-plaza | `-54.3,83.9,12,8,300` | paving, benches, spruces |
| eye-path | `49.6,-37.9,12,8,60` | a path through a lawn, a glass tower |
| eye-road | `-58,-394.5,12,8,255` | road, kerbs, moving cars |
| eye-crossing | `-375.1,-73.9,12,8,45` | paint, a ramp, a building front |
| eye-glass | `352.2,164.7,12,8,45` | a glass wall up close |
| eye-tree | `-90,90,40,8,60` | bark and a crown from below |

Compare each with a real photo of the place. Do not commit photos we have no licence for.

### 1. Small steps (S each)

The first four were tried and worked.

1. **Paving joints.** `viewer/src/lighting/look.ts:23-39` already draws joints, but only in Explore 3D and only to 34 m. Move them into the
   paving branch of `viewer/src/life/nature/grass.ts:117-131`. Start with 1.5 m slabs, joints about 15 mm wide and 45 % darker, slab
   tones of ±4.5 %, one group of 2 x 3 slabs in 20 a fifth darker, all fading from 60 to 160 m. In the same range, read the aerial 4 mip
   levels blurrier, so it gives only the broad colour.
   OpenStreetMap says where: of 2,513 mapped footways, 1,007 are `concrete`, 229 `paving_stones`, 538 `asphalt`, 665 untagged
   (`data/osm_ground.json`). Asphalt gets no joints. Paths cross the grid at an angle, so the ground bake
   (`viewer/src/map/ground/osmGround.ts`) must write each path's direction.
2. **Local contrast.** In High's last pass (`layer()` in `viewer/src/post.ts`), divide each pixel's brightness by that of a blurred copy, and
   multiply the pixel by the result to the power 0.3. The mip levels of the finished picture serve as the blurred copy. At 0.5 the roofs get a
   bright halo. Do it in `show` only, or a resting picture gets it twice. Hues stay, but check routes and the map modes against it.
3. **Real clouds.** In `cloudySky()` (`viewer/src/lighting/sky.ts:52`), lay a photographed cloud mask over our gradient in place of the 26
   painted puffs. `skyDome.ts` can stay: it tells cloud from sky by colour. Source: Poly Haven `kloofendal_48d_partly_cloudy_puresky`, CC0.
   Let the live weather set how much cloud shows.
4. **Smaller leaves on the hull.** `lifeHull()` in `viewer/src/map/ground/instancing/foliage.ts:181`: `vec2(0.17, 0.34)` to about
   `vec2(0.45, 0.9)`. They are 15 to 24 cm long today.
5. **Shade under moving cars.** They have no shadow at all (`viewer/src/life/movers/movers.ts:52`), so they float. One soft dark quad each,
   built like `cars/glow.ts`, 1.7 m wider than the car.
6. **Sharp walls at a slant.** Set `anisotropy` to 8 on wall pictures (`viewer/src/campus/modelLook.ts:62`). Today it is 1. Pictures read
   through `lifeTex()` (`viewer/src/life/glsl.ts`) ignore it.
7. **The strips under the walls.** `viewer/src/campus/footings.ts:11` never goes through `prep()`, so they miss our haze, snow and lamp light.
   This is a bug.
8. **Windows light up one by one** at dusk, not all together (`viewer/src/life/light/night.ts:50-55`). The rooms come from `city/`, so this
   needs a yes.

### 2. Ground with edges (L)

1. **Heights, then kerbs.** Today paths lie only 4 cm above the road, and lawns 16 cm under it (`viewer/src/map/ground/osmGround.ts:20-33`).
   A kerb needs about 12 cm. Paths must keep meeting the doors, so the roads have to sink. But these heights are layers: where two shapes
   overlap, the higher one covers the lower. So cut the lawns along the roads first, or they will hide them. Routes, paint, cars and
   props stand on the same heights, so try one street first.
   Then add a strip 0.15 m wide with a face and a top, in pieces of 1.5 to 5 m, sloping down at crossings.
   `viewer/src/map/ground/snowbanks.ts` already walks both sides of each road and leaves gaps where it should.
2. **Asphalt.** Its grain is coarse and pale up close. Give it a real asphalt layer near the eye, tinted by today's colour, gone by 30 m.
3. **Worn paint** (S). Lines wear off the high grains of the asphalt first.
4. **Lawn edges** (S). Longer grass where a lawn meets a path.
5. **Marks** (L, needs a yes, see below). Cracks, patches, stains and a dirt strip at the foot of walls, scattered with a fixed seed.

### 3. Trees with branches (XL)

Leaf photos alone did not help, so the closed hull has to go near the eye.

1. `models/_trees` (`broadleaf.py`, `conifers.py`, `crowns.py`) writes each kind's branches and leaf places.
2. A spray sheet from free leaf scans or Blender renders, cells of 512 px, near neutral in colour so the seasons still work.
3. A near level in `foliage.ts` without the hull, and a first step in `TREE_UNTIL` (`viewer/src/map/ground/dressing.ts:25`). Start with
   20, 45 and 100 m. Theirs are 19, 44 and 85 m, with twigs down to 4 mm thick in the nearest.
4. Then light through the leaves, added at `lights_fragment_end` (later is too late: our film curve has run). Theirs is 2 x leaf colour x
   (0.4 x back + 0.3 x forward cubed), where back is `clamp(0.4 - 0.6 * N.L)` and forward is how directly you look at the sun.

Do one kind first (`green_ash`) and stop if it does not look better from below, from the street and from above.

### 4. Windows that know their size (L for three buildings, XL for all)

Our glass is cut into cells of 1.5 x 3.8 m that ignore the real panes (`viewer/src/life/light/glass.ts:45-61`), so reflections break in the
middle of a pane.

1. First (S): start that grid at each building's own corner and ground floor, as `night.ts:20-26` already does.
2. `punched()` and `curtain()` in `models/_tools/archgeo.py` write the place in the pane and the pane's size into the glass UVs. Only 50 and
   38 of the 132 build files call them. The others draw windows of their own.
3. `glass.ts` reads them, and draws a frame about 5 cm wide and a false depth of 15 cm. Buildings not rebuilt yet keep today's grid.
4. Blinds and rooms by day, from the `rooms()` that already draws them at night (in `city/`, needs a yes).

Prove it on TFDL, MSC and AB, then rebuild the rest. It can save triangles too: window bars are about 204,000 of High's 914,661 (22 %).

### 5. A steady picture (XL)

On High the smoothing of a resting picture never runs outdoors, because moving scenery is on by default (`viewer/src/stage.ts:261`; read in
the code, not checked on screen). So leaves, rails and shadow edges stay rough.

Add temporal anti-aliasing: shift each frame by under a pixel and blend it into the last ones. Their phone version is one pass and enough:
16 offsets, up to 28 frames at rest and 5 in motion, old colours held to the range of the 3 x 3 new pixels round them. Routes and marks are
drawn after it. The main risk is trails behind cars and swaying leaves, so keep today's path behind a switch.

Then draw fewer pixels and let it rebuild the rest. On this laptop at 1600 x 900 that saves only 2 to 4 ms (calculated). On a sharp screen,
where High draws up to four times the pixels, it saves far more.

### 6. Room for detail (L)

All buildings together cost only 2 to 4 ms today, so this waits until near ones get richer.

1. **Distance levels for buildings.** Every building shows one version at any distance (`viewer/src/campus/exterior.ts`). The `_md` and `_lo`
   files exist. Show the full one to 120 m, `_md` to 640 m, `_lo` beyond, with 28 m of slack. 16 of 131 buildings use other materials in
   `_md`, so swap with `setVisibleAt`.
2. **Fades.** Trees and cars change level at once (`viewer/src/map/ground/instancing/tierBatch.ts`). Cross them over 0.7 s with a dither,
   after step 5, or the dither shows as grain.
3. **Smaller aerial in memory.** It takes about 164 MB on High. Compressed (KTX2) it takes about 41 MB (calculated), but the download grows
   and we have no encoder installed yet.

### 7. Light (L)

1. **Contact shading only in shade** (M). Today it also darkens sunlit ground and route lines (`viewer/src/post.ts:57`).
2. **One print at the end.** Keep light in half-float and turn it into screen colours once. Today each material does it for itself
   (`viewer/src/life/light/grade.ts:62`), which rules out a real glow round lamps.
3. **Sky light by place**, from the baked map in `data/ultra`. That map holds the trees as solid blocks, so take them out first.
4. **A sharper shadow square near the walker.** Ours has 6.3 cm per texel there, theirs 0.9 cm.
5. **Wet ground** when it rains.

### Later, if ever

- **Photographed wall materials.** They show only within about 30 m. Eight scans would do.
- **Real buildings in the glass.** `data/ultra` already holds heights in 1 m cells and wall colours in 4 m cells.
- **WebGPU.** About 30 files edit three.js shaders as text and would need rewriting. Nothing above needs it.

## How they do it

From reading their shipped code (three.js r186, WebGPU with a WebGL2 fallback):

- **Ground.** Every pavement slab is its own polygon, 1.52 m wide, with its own tone and a slight tilt. Kerbs are stones with gaps. 82 small
  pictures of cracks, patches and stains lie on top.
- **Walls.** 60 free scans (ambientCG, Poly Haven), stored as "colour divided by its mean", so one brick scan serves every brick colour. One
  noise picture, read at 4 m and 14 m, adds blotches, streaks and dirt.
- **Windows.** One flat rectangle each. It carries its own size, and the shader draws frame, bars, depth, blinds and a room behind it.
- **Trees.** 20 shapes stored as branches plus places for leaf sprays. Three levels of detail, then a picture card.
- **Sky.** Computed from air physics, then graded by hand, with three photographed cloud pictures of 95 KB in all.
- **Light.** Kept in real units and turned into screen colours once, at the end. There, dark places are lifted, bright ones held back, and
  contrast raised to the power 1.53. A worker measures how much sky each spot sees.
- **Steady picture.** Each frame adds to the ones before it, up to 90 of them.
- **Speed.** Tiles of 128 m in three rings (120 m, 640 m, beyond), built by six workers, faded over 0.7 s. The GPU drops what is hidden.

None of the look needs WebGPU. The GPU culling does.

How the work was run, by the author's own account: more than 100 agents, one tiny job each ("one agent did only the trees"). The agents built
their own tester, a robot cyclist that looked for places to get stuck. A pair with only "make it faster" cut the wait from 48 s to under
20 s. Cost and time were not published. Their build also ships about 1,000 named camera spots and a link that opens any of them.

## What was measured

Both pages on the laptop's own graphics chip (Intel Iris Xe), 1600 x 900, their "high" at five spots (three timed) against our High at eight:

| | bikenyc | ours |
| --- | --- | --- |
| Time per frame | 33 to 50 ms | 20 to 31 ms |
| Triangles drawn | 1.1 to 3.4 million | 1.3 to 2.5 million |
| Draw calls | 51 to 127 | 145 to 304 |
| Download | 50 MB before the first view (phone: 21 MB) | about 33 MB for the whole campus |

One run each, so read these as rough. Their time includes moving people and cars, ours only the drawing. Theirs ran on WebGPU. Their WebGL2
fallback uses a lower setting, and it never finished loading here.

Where our time goes, by hiding one part at a time in five views:

| Ground | Trees | Buildings | Contact shading | New shadow map |
| --- | --- | --- | --- | --- |
| 2 to 4 ms | 1 to 6 ms | 2 to 4 ms | 3 to 5 ms | 2 to 6 ms, only when it is redrawn |

About half of a frame depends on the number of pixels.

What fills our picture, from 36 random points on campus paths with a level gaze, and 14 map views from 150 m:

| | Ground | Walls and roofs | Trees | Sky | Glass |
| --- | --- | --- | --- | --- | --- |
| Eye level | 46 % | 18 % | 14 % | 9 % | 7 % |
| Map, 150 m | 49 % | 35 % | 9 % | 0 % | 4 % |

## What was tried

Each trial changed a page inside the browser only. Nothing was committed.

| Trial | Result |
| --- | --- |
| Theirs at its "low" setting: no ambient occlusion or motion blur, shorter distances, smaller shadow maps | Looks nearly the same |
| Theirs with 60 colour and 61 relief pictures replaced by one flat tone each (brick and cobbles escaped) | Still looks real. Only the grain near the feet is gone |
| Theirs without its local contrast | **Grey and hazy**, though still real |
| Theirs with the same sky light everywhere | Looks nearly the same in three sunny views |
| Ours: paving joints, each slab its own tone, the blurry aerial softened up close | **The largest change of all**, for about 12 lines of shader |
| Ours: local contrast in the last pass | **Clear win in every view, the map included**, for 5 lines and at most 1 ms |
| Ours: photographed clouds over our own sky colours | **Clear win**, one picture of 150 to 260 KB |
| Ours: leaves on the crown's hull made 2.6 times smaller | Small win, one line |
| Ours: leaf photos on the cards, and light through the leaves | Almost nothing. The crown is still a closed ball |
| Ours: photographed concrete on the walls | Almost nothing at 20 to 50 m. One wall looked worse |
| Ours: less sky light everywhere (`OPEN` 0.9 to 0.55) | Barely visible |
| Ours: High reads the baked sky light that Ultra uses | Small gain on walls. Shade under trees turns black |

The lesson for the order: **shapes, lines and contrast first, then sky and trees. Light by place and photo textures come late.**

## Not worth copying

- Crowds: we draw no people on purpose.
- Random house fronts, tile streaming and a 50 MB first load: our campus is one known place.
- GPU culling: sorting out 8,000 of our trees and cars takes 0.13 ms.
- Motion blur, film grain and an exposure that drifts: a map must keep its colours.
- Moss, rust and chipped paint: wrong for a kept campus.

We are level or ahead on grass, fallen leaves, snow, seasons, live weather, the mountain skyline and everything indoors.

## Decisions for the owner

1. **Who sees it?** Graphics start at Very low for everyone, so a first visit shows none of this. Keep that, or start capable desktops on
   Auto?
2. **How much may the ground guess?** `PRODUCT.md` allows guesses that do not change where someone goes. Joint spacing seems fine by that
   rule. Cracks and stains would be made up, so they need a yes.
3. **Eye level or map first?** This plan serves eye level (Explore 3D and close views). From the map view only local contrast helped.
4. **May steps 1.8 and 4.4 use the room code in `city/`?** That folder is off limits for now.

## How to run it

- One small job per agent, with one view and one check each. Steps 1.1 to 1.8 can run side by side.
- Kerbs, trees and windows each start as one street, one tree, three buildings. Stop there if the pictures do not improve.
- Build a tester that walks campus paths and photographs what looks wrong, as they did with their cyclist.
- One person or agent does nothing but speed.

## How this was checked, and what was not

- Their shipped code was read, not their source. Six agents read one part each, and two more tried to refute the findings.
- Both checkers, from code alone, rank sky light by place much higher than this plan does. The two trials of it did not bear that out.
- The trials were judged by eye on three to seven views each, ours in July at 13:00. No phone was used.
- Costs written for steps not yet built are estimates.

Sources: [bikenyc](https://bikenyc.netlify.app/) and its credits page;
[teardown by Satyajit](https://ai.satyajit.si/articles/bike-around-nyc);
[Inven Global on the author's thread](https://www.invenglobal.com/articles/30341/100-claude-opus-56-agents-rebuild-manhattan-and-you-can-bike-through-it).
Clouds in the picture: Poly Haven, Greg Zaal and Jarod Guest, CC0.
