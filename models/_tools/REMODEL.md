# Remodel recipe (archkit)

Rebuild one building `<CODE>` with real depth (recessed windows, mullions, piers, canopies,
parapets, rooftop units) and shared PBR materials, in three LOD tiers. Work only in
`models/<CODE>/`. Never edit `models/_shared/` or `models/_tools/`: if a helper or material is
missing, fake it with what exists and say so in your report. Worked example: `models/MSC/`
(`build.py`, `refpack/REFS.md`).

This file is self-contained. It overrides `TEMPLATE.md` wherever they conflict: ROOT is your
worktree root (`ROOT=$(git rev-parse --show-toplevel)`, not `campusfinder-models`), start from
`archkit_template.py` (not `build_template.py`), the `<CODE>.blend` written by the build IS
committed (no `work.blend`), outlines are in `models/<CODE>/refpack/plans/outlines.json`.

## Efficiency (aim to finish within ~150k tokens)

- Downscale every image to 768 px or less before viewing (`magick in -resize 768x768\> out`);
  crop (`magick in -crop WxH+X+Y out`) instead of re-viewing a full image.
- Do not re-read large files (this one, build outputs, MSC). Grep for what you need.
- At most 2-3 build/compare iterations. Massing and heights first, then entrances; stop when
  silhouette, main materials and every entrance match.
- Quality first: detail the refs show beats a low triangle count. Spend the hi budget on it
  (entrances, canopies, rails) before simplifying; the budgets below are caps, not targets.

## Rules

- Photos in `refs/`: only CC0, CC BY, CC BY-SA or public domain, at most 768 px, each listed in
  `refs/SOURCES.md` (file, URL, author, licence). Anything else (Street View, Flickr ARR, Esri
  imagery, LiDAR rasters) goes in `refs/view_only/` (gitignored): look and measure, never commit,
  and put cmps made from them in `renders/view_only/`.
- OSM footprints are ODbL: name the way in `refs/SOURCES.md` (meta.json gets it automatically).
- UCalgary floor plans: commit only the derived plots in `refpack/plans/`.
- No signage, posters, ads, political or religious content.

## Frame

Model frame: metres, +X east, +Y north, +Z up; origin = vertex-mean centroid of the OSM ring
(`centroid_latlon` in outlines.json; no OSM entry for CHC-CHG, CC, DTC, GA, GS, MF: centroid of
the plan outlines; CC, DTC, GA, GS, MF are not geo-registered, say so). z = 0 is the floor of the
lowest above-ground storey (main entrance). lat/lon to model frame:
`x = (lon - lon0) * 111320 * cos(lat0)`, `y = (lat - lat0) * 110540`.

## Steps

    ROOT=$(git rev-parse --show-toplevel); M=$ROOT/models

1. **Plans**: `python3 -I $M/_tools/extract_plans.py <CODE> [--storey 4.0]` writes
   `refpack/plans/<level>.png` and `outlines.json`. Plan/OSM IoU below ~0.85: trust OSM.
   `z_estimate` is a guess from the floor order; `raster_only` floors have only a PNG.
2. **Heights** (best source, use it for every height and terrace outline):
   `python3 -I $M/_tools/lidar_heights.py <CODE> [--cell 4] [--at=x,y ...]` reads NRCan HRDEM 1 m
   LiDAR (2020) DSM and DTM over the footprint (~3 s) and prints the ground datum, ground by side,
   roof levels (DSM histogram peaks with areas), a DSM grid, and ground/DSM at each `--at` point.
   Writes `refs/view_only/lidar.npz|lidar_heights.txt|lidar.png`. Heights are above its datum
   (10th percentile of the ground outside the walls); shift to your z = 0. Trees read as roofs.
   On MSC it gives levels within 0.2 m of the hand-measured ones.
3. **References**: write `refpack/REFS.md` like MSC's: sources and dates, massing table, facades,
   known gaps; mark every item [seen], [lidar], [sat], [plan] or [inferred]. Street View via any
   browser tool (Maps URL with `map_action=pano`); roofs from Esri World Imagery tiles
   `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`
   (zoom 19-20, view-only). Search Wikimedia Commons for free photos.
4. **Build**: `cp $M/_tools/archkit_template.py $M/<CODE>/build.py`, edit BUILD, then

       flatpak run org.blender.Blender -b --factory-startup --python-expr \
         "import runpy; print(runpy.run_path('$M/<CODE>/build.py')['main']())"

   ~10-30 s. Writes `<CODE>.blend`, three glbs, `meta.json`, `renders/overview.jpg` (tight oblique
   from the SW; set `CAMERAS["overview"]` to change it) and `renders/<name>.png` per `CAMERAS`.
   `MK_CAMS=a,b flatpak run ...` renders only those cameras, from
   `CAMERAS` or `VIEWS` (view-only, to `renders/view_only/`; never rendered without MK_CAMS).
   To view lo/md: open the .blend, `ak.show_tier("lo")`, then `mk.render(...)`.
5. **Cameras**: committable photo: pick 6+ non-coplanar points (corners, roof-line ends, storey
   lines on two faces), `mk.fit_camera(world, px, (w, h), guess=None)`; pass
   `guess=(loc, target, lens)` if the points are coplanar or it diverges; rms > ~15 px = a wrong
   point. No clear corners (MSC ref1): place `(loc, target, lens)` by hand from known widths and
   the horizon. Street View: `ak.sv_cam(x, y, z, heading, pitch, vfov, (w, h))` from the pano URL,
   matched to a screenshot of the same aspect. Roof check: a camera straight down from 700 m
   (MSC `vo_top`) against the satellite tile.
6. **Compare**: `$M/_tools/cmp.sh renders/<name>.png refs/<photo>.jpg renders/cmp_<name>.jpg`
   (render | photo, 640 px high; `renders/view_only/` for view-only photos).
7. **Ground fit**: `cd $ROOT/viewer && npm run check:ground -- <CODE>` (~1 s, reads the built glb).
   FAIL = the bottom floats or sinks over 0.5 m against the drawn terrain, at the printed world x,z.
   Model the real lower storey, plinth or wall there (LiDAR `--at`), or say why the terrain is wrong.

## Gotchas

- One headless build runs at a time on this machine (`modelcam.py` takes a lock on import); the others print
  `waiting for another Blender build to finish`. Allow for the wait in a `timeout`. Previews render on the GPU.
- Blender is a flatpak with a private `/tmp` and its own cwd: keep files under `/home` and pass
  absolute paths everywhere, including a `.blend` to open (`flatpak run org.blender.Blender -b
  $M/<CODE>/<CODE>.blend --python-expr ...`). The MCP tool `mcp__blender__execute_blender_code_for_cli`
  takes the same `runpy` line.
- Street View URL `@lat,lon,3a,<f>y,<h>h,<t>t`: `y` is the VERTICAL fov, heading `h`, pitch =
  `t` - 90. Its camera altitude reads ~1.5 m high (other datum): take z = LiDAR ground at the pano
  (`--at=x,y`) + 2.5 m, as MSC did.
- Old photos may predate renovations (MSC's drum and towers were raised): trust LiDAR and recent
  Street View for heights, date every source.

## Entrances (mandatory)

People find a building by its doors, so every public entrance is modelled, always with
`ak.entrance` (no hand-made doors).

- **Where**: `python3 models/_tools/osm_doors.py <CODE>` lists the local OSM entrance nodes in the model
  frame, snapped to the nearest footprint edge (edge index, u). For node ids, ask Overpass:
  OSM entrance nodes on or near the footprint (Overpass:
  `way(<osm id>);node(w)[entrance];out;` plus `node(around:30,<lat>,<lon>)[entrance];out;`), then
  doors seen in photos. Name each node id in the docstring; mark position and look [seen]/[inferred].
- **Look**: match eye-level refs (Street View, Apple Look Around, UCalgary and Wikimedia photos):
  recess depth, leaf count and width, transom, canopy and fascia, columns, steps, rails, ramp,
  opener post. Mark each [seen] or [inferred] in `refpack/REFS.md`.
- **Hole**: leave the facade empty over `u0..u1 x z..top` (split curtain/pattern runs at the hole
  edges, start mullions above it); `entrance()` fills it, lo included.
- **Cameras**: one eye-level camera per entrance in `CAMERAS`, `ent_<face>` (1.7 m high, 8-15 m
  out, e.g. `((w.p(u + du, out, 1.7), w.p(u, 0, 1.6), 24.0), (1024, 640))`), plus a before/after
  `cmp.sh` pair of the main entrance. Cmps against view-only refs go to `renders/view_only/`.
- The render ground sits at z = -0.02: steps down to a lower grade are hidden under it. Render
  those cameras from the saved `.blend` with the ground plane (`mk.render_setup()[0]`) moved down.

## Budgets (checked by `ak.budget`; the build raises when over)

| Tier | File | Triangles | Materials (= draw calls) | Contents |
|---|---|---|---|---|
| hi | `<CODE>.glb` (viewer default) | 30 000 | 8 | everything |
| md | `<CODE>_md.glb` | 12 000 | 8 | massing, roofs, facade relief |
| lo | `<CODE>_lo.glb` | 3 000 | 3 | massing, roofs, flat facades |

Every glb is at most 400 KB (Draco). Pick at most 8 library materials per building; map the
extras to 3 for lo with `LO_MERGE` (e.g. coping and spandrel onto wall and glass).

## LOD tags

Each helper call takes `tag=` (the defaults are listed below). A tier draws these tags:

| Tag | Drawn in | Use for |
|---|---|---|
| `lo` | lo, md, hi | massing walls, roofs, parapets, penthouses, curtain-wall glass |
| `md` | md, hi | holed walls, reveals, recessed glass, mullions, piers, bands |
| `hi` | hi | sills, canopies, fins, rooftop units, skylights, railings, stairs |
| `lo_only` | lo | flat stand-ins that md/hi geometry replaces |

Never put a `lo`/`md` face where a higher tier adds a face in the same plane: either the
lower face is `lo_only`, or the new geometry stands in front of it (mullions on glass). No two
boxes may share a face plane (z-fighting): offset by 1 cm or more, or stop one short (piers end
0.1 m under the coping; bands stop between piers). Faces are one-sided and face outward.

## API (`import archkit as ak`)

Rings are CCW `(x, y)` lists (`mk.ring(outlines["osm_footprint"])`). `w = ak.walls(ring)[i]`
runs from vertex i to i+1 and faces out on its right; u = metres along it, o = metres out
(negative = into the building), z = height.

| Call | Does (default tag) |
|---|---|
| `K = ak.Kit()` | geometry store |
| `K.tint[mat] = (r, g, b)`; `with K.tinted((r, g, b)):` | darken one material on this building; darken only the faces added inside the block (nests, multiplies on tint) |
| `ak.spaced(L, width, pitch, margin)`, `ak.rows(z0, n, storey, sill, head)`, `ak.grid(cols, rows, mat)` | window positions |
| `ak.punched(K, w, z0, z1, mat, openings, glass, depth, mullion, frame, sill, u0, u1, mtag)` | wall with recessed openings `(u0, u1, z0, z1[, mat])`; doors are openings from z0 (lo_only bands, md holes/reveals/glass/mullions, hi sills; `mtag="hi"` moves mullions to hi when md is tight) |
| `ak.ribbon(K, w, z0, z1, mat, bands, glass, margin, mullion)` | strip windows |
| `ak.curtain(K, w, z0, z1, glass, frame, u0, u1, mullion, transoms, spandrels, bar)` | glass (lo) + mullion/transom bars (md) |
| `w.quad(K, tag, mat, u0, u1, z0, z1, o)` | flat facade patch (blank walls: tag `lo`) |
| `w.box(K, tag, mat, u0, u1, z0, z1, o0, o1, back, bottom)` | any box out of the wall |
| `ak.piers(K, w, us, width, z0, z1, depth, mat)` | piers/pilasters (md); thin + `tag="hi"` = fins |
| `ak.band(K, w, z0, z1, depth, mat, u0, u1)` | spandrel band, cornice (md); repeat thin ones for louvres |
| `ak.canopy(K, w, u0, u1, z, out, mat, thick, soffit)` | canopy/overhang (hi) |
| `ak.entrance(K, w, u0, u1, z, doors, leaf, at, head, top, recess, glass, frame, wall, stone, transom, canopy, steps, ramp, opener)` | entrance in the empty hole `u0..u1 x z..top`: lo_only flat glass; md recess returns/soffit/floor, glass, storefront frame, transom, canopy with fascia and columns, landing, steps, ramp; hi door leaves, pulls, push bars, handrails, opener post. Materials are names or `(name, rgb tint)`; `canopy`, `steps`, `ramp` are dicts (see the docstring) |
| `ak.rod(K, tag, mat, p, q, r)` | square bar between two 3D points (sloped rails, hanger rods, struts) |
| `ak.prism(K, ring, z0, z1, side, top, tag)` | massing, penthouse (lo); rooftop unit with `tag="hi"` |
| `ak.slab(K, ring, z0, z1, mat, soffit)` | overhanging roof or floor plate (lo) |
| `ak.parapet(K, ring, z_roof, h, mat, coping, roof, t)` | inner face, coping with lip, roof (lo); facades must reach z_roof + h |
| `K.poly(tag, mat, ring, z)` | flat roof or terrace |
| `ak.pitched(K, ring4, z, rise, mat, end, hip)` | gable/hip roof on 4 corners (lo) |
| `ak.skylight(K, ring, z, curb, glass, curb_mat, rise)` | flat or pyramid skylight (hi) |
| `ak.stairs(K, w, u0, u1, z0, z1, n, mat, run)`, `ak.railing(K, pts, z, mat, h, post)` | hi |
| `ak.rotate(pts, deg, c)` | plan drawn on a rotated grid (u, v) -> model frame |
| `ak.circle(c, r, n)`, `ak.half_round(c, r, back, facing, n)`, `ak.stadium(c, half_w, half_l, n, deg)` | round, half-round stair tower, oval plans (CCW) |
| `ak.inside(p, poly)`, `ak.on_ring(p, pts, tol, closed)` | point in polygon; point on an edge (is this edge shared with the storey above?) |
| `ak.loft(K, tag, mat, lo, zlo, hi, zhi)`, `ak.loft_stack(K, tag, mat, [(ring, z), ...], cap)` | sloped band between matching rings (glazing leaning in, mansard); stack of them (oval vault of shrinking stadiums) |
| `ak.slope_bars(K, lo, zlo, hi, zhi, mat, pitch, width, proud)` | glazing bars up a loft (hi) |
| `ak.dome(K, c, r, z, rise, mat, n, steps)`, `ak.vault(K, a, b, width, z, rise, mat, n, end)` | dome; barrel vault along a -> b (lo) |
| `ak.cylinder(K, c, r, z0, z1, mat, top, n, frame, transoms, windows, glass, facets, width)` | round tower or glass drum; `frame` + `transoms` = bars (md); `windows` rows punched into `facets` |
| `ak.overview(K, bearing, elev, size, fill)`, `ak.sv_cam(...)` | tight oblique camera; Street View camera (step 5) |
| `ak.run(K, code, out, outlines, refs, lo_merge, cameras, render, ao, views=, **meta)` | the pipeline; returns meta |

`mk.rect(cx, cy, w, d, angle)`, `mk.offset_ring(ring, d)` (d < 0 inward), `mk.load_outlines`,
`mk.fit_camera`, `mk.render(path, cam, size)`, `mk.render_setup()` come from `modelkit`.
Self-checks: `python3 $M/_tools/archgeo.py`, `archshapes.py`, `archcams.py`, `archentry.py`.

## Materials (`models/_shared/materials/`)

`library.json` lists all 35: colour (sRGB), metallic, roughness, texture files, `tile_m` (metres
per texture repeat; UVs are world-scale, set automatically) and a `use` line. `preview.jpg`
shows them in library order, 7 per row, back row first. Brick, concrete, stone, panels, ribs,
roofs and wood are textured; glass, mullions and trim are plain factors.

- Masonry: `cf_brick_red|brown|buff`, `cf_precast_cream`, `cf_concrete_grey|board|ribbed`, `cf_aggregate`, `cf_stucco`, `cf_sandstone`
- Metal: `cf_metal_silver|white|dark|corten`, `cf_ribbed_silver|dark`, `cf_rooftop_mech`
- Roof/ground: `cf_roof_white|grey|black|gravel|green`, `cf_pavement`, `cf_cedar` (soffits)
- Glass: `cf_glass_blue|green|dark|clear|spandrel|skylight`
- Frames/trim: `cf_mullion_bronze|black|silver`, `cf_trim_dark|white`

A material name means the same factors in every building (the viewer shares it). Colour shifts
go in vertex colour COLOR_0 (sRGB multipliers, so they only darken; baked AO multiplies on top):
`K.tint[mat]` for the whole material, `K.tinted(...)` per part. Two shades of one material (cream
walls, grey towers): use the lighter shade's material and darken the other parts. Never create
new materials in build.py.

## Output (`models/<CODE>/`)

Commit `build.py`, `<CODE>.blend`, `<CODE>.glb`, `<CODE>_md.glb`, `<CODE>_lo.glb`, `meta.json`,
`refpack/`, free-licence `refs/`, `renders/overview.jpg` and cmp jpgs of free photos. `meta.json`
holds building, centroid_latlon, height_m, triangles/bytes/draw_calls/materials (hi tier),
`lods.md`, `lods.lo`, refs (count of committable photos), osm, plus `ak.run` keyword extras
(`name=`, `storeys=`, `notes=`). `models/<CODE>/.gitignore` (replace an old `*.blend*` line):

    *.blend1
    *.blend@
    renders/*.png
    renders/view_only/
    refs/view_only/

## Report back

Triangles and bytes per tier, materials used, faces covered by photos, each entrance (OSM node,
refs, [seen]/[inferred], render), everything [inferred], any IoU or placement warning, and any
helper or material you lacked.
