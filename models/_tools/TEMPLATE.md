# Building model recipe

How to build the mobile exterior of one campus building `<CODE>` (the codes in `data/campus.json`,
for example `CSSH`). TFDL is the worked example: `models/TFDL/refpack/REFS.md` (the reference pack)
and `models/TFDL/build.py` (the build; it is on archkit now, see `REMODEL.md`). Work only in `models/<CODE>/`. Do not edit `models/_shared/`
or `models/_tools/`. If the kit lacks a tile or a helper, say so in your report.

## Budget (hard limits, checked by `mk.budget`)

| Item | Limit |
|---|---|
| Triangles | 10 000 max. Most buildings need 300-3 000. TFDL needed 1 579 on this kit |
| glb size | 250 KB max (Draco). Typical size is 3-40 KB |
| Draw calls / materials | 1 / 1: one mesh, the shared trim material |
| Textures | only `models/_shared/facade_trim.webp` and `facade_trim_mr.webp`, referenced as `../_shared/`. Never add a texture |

Geometry describes the silhouette only. Windows, mullions and panels come from the trim tiles
(see `models/_shared/TRIM.md` for the tile list and real-world sizes). Glass is opaque.

## Licence rules

- **Committable photos** (`models/<CODE>/refs/`): only CC0, CC BY, CC BY-SA, or public domain.
  Downscale them to 768 px max on the long side. List every photo in `refs/SOURCES.md`
  (file, URL, author, licence).
- **View-only photos** (NC, ND, all rights reserved, or unknown licence) go in
  `refs/view_only/`, which is gitignored. Use them only to look and measure. Never commit them.
  Never commit a cmp image made from one: put it in `renders/view_only/`.
- Textures are procedural only (the shared trim). No photo pixel ends up in a model.
- OSM footprints are ODbL: name the OSM way in `refs/SOURCES.md` and in `meta.json`.
- The UCalgary floor plans in `data/` are © University of Calgary. Commit only derived outline
  plots (`refpack/plans/`), as TFDL does.

## Frames

- `data/layout.json`: world metres, x east, **y south**. A floor maps as
  `world = origin + R(rot) * pagePt * mpp`.
- **Model frame** (outlines.json, Blender, meta): metres, **+X east, +Y north, +Z up**. The origin
  is the vertex-mean centroid of the OSM ring at ground. If the building has no OSM entry
  (CHC-CHG, CC, DTC, GA, GS, MF), the origin is the centroid of the plan outlines.
  `centroid_latlon` in meta.json places the model on the map. z = 0 is the floor of the lowest
  above-ground storey. The glTF export converts to +Y up.
- Buildings whose layout status is `other_component` (CC, DTC, GA, GS, MF) are not
  geo-registered, so their `centroid_latlon` is only approximate. Say so in your report.

## Steps

All paths are absolute. Blender is a flatpak with a private `/tmp`, so keep every file under `/home`.
`ROOT=/home/thomas/CodeBase/campusfinder-models`.

1. **Plans and outlines**

       python3 -I $ROOT/models/_tools/extract_plans.py <CODE> [--storey 4.0]

   This writes `models/<CODE>/refpack/plans/<level>.png` and `outlines.json`. Check the
   printed IoU values. Plan footprint/OSM IoU below about 0.85 means a placement problem:
   trust OSM for the footprint. Floors with `raster_only` have no polygon. Read their PNG, which
   shows the screenshot fitted onto OSM. `z_estimate` is a guess from the floor order. Correct
   it from photos (count the storeys).
   To view a PNG, downscale it first: `magick in.png -resize 768x768\> out.png`.

2. **References**: find photos of every face, roof views where possible, and the storey count.
   Write `refpack/REFS.md`. Use TFDL's as the model: per face, mark each item as
   [seen] (in a photo), [plan] (read from the plans) or [inferred] (deduced, not seen).
   Put photos in `refs/` or `refs/view_only/` according to the licence rules above.

3. **Blend file** (scratch only, never committed):

       flatpak run org.blender.Blender -b --factory-startup --python-expr "import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.wm.save_as_mainfile(filepath='$ROOT/models/<CODE>/work.blend')"

4. **Build script**: `cp $ROOT/models/_tools/build_template.py $ROOT/models/<CODE>/build.py`, then
   edit the BUILD section. Keep the code on disk and run it through a short stub, either
   from the MCP tool:

       mcp__blender__execute_blender_code_for_cli(
           blend_file="<ROOT>/models/<CODE>/work.blend",
           code='import runpy; result = runpy.run_path("<ROOT>/models/<CODE>/build.py")["main"](render=True)')

   or headless from the shell, with absolute paths (the flatpak's working directory is not yours):

       flatpak run org.blender.Blender -b $ROOT/models/<CODE>/work.blend --python-expr "import runpy; print(runpy.run_path('$ROOT/models/<CODE>/build.py')['main']())"

   A run takes about 10 s with renders. `main()` returns the meta dict and raises if the model
   is over budget.

5. **Cameras**: for each committable photo, pick 6 or more clear points (building corners,
   roof-line ends, storey lines on two faces), read their model-frame xyz from outlines.json
   and your heights, and read their pixel positions in the photo at its committed size.
   `mk.fit_camera(world, px, (w, h))` uses a DLT start, which needs points that are not all
   coplanar. Pass `guess=(loc, target, lens)` when the points are coplanar or the fit diverges.
   Put the result in `CAMERAS["ref1_x"] = (fit, (w, h))`. An rms above about 15 px means a
   point is wrong.

6. **Compare**:

       $ROOT/models/_tools/cmp.sh renders/ref1_x.png refs/ref1_x.jpg renders/cmp_ref1_x.jpg

   This gives render | photo at the same height (640 px max). Downscale it to 768 px before you
   look at it. Iterate on massing first (heights, setbacks, roof boxes), then on tile choice and
   tints. Stop when the silhouette and the main materials match. Do not chase small details.

## modelkit cheat sheet (`import modelkit as mk`)

| Call | Does |
|---|---|
| `mk.load_outlines(code)`, `mk.ring(coords)` | outlines.json; any ring becomes CCW (x, y) tuples, not closed |
| `mk.rect(cx, cy, w, d, angle)`, `mk.offset_ring(ring, d)` | rectangle; mitred offset (d < 0 is inward) |
| `B = mk.Builder()` | accumulates faces with trim UVs and a vertex colour |
| `mk.extrude(B, ring, bands, roof=tile, rng=, jit=(lo, hi))` | walls per band `(z0, z1, tile[, tint])`, stacked on the tile height; flat roof |
| `mk.storeys(z0, z1, n, tile, tint)` | n equal storey bands |
| `mk.inset_band(B, ring, z0, z1, depth, tile)` | recessed band with soffit and sill |
| `mk.parapet(B, ring, z_roof, h, t, outer, inner, cap, roof)` | parapet plus the roof surface |
| `mk.prism(B, ring, z0, z1, tile, top)` | penthouse, mechanical box, stair core |
| `W = mk.walls(B, ring)[i]` (or `mk.Wall(B, a, b)`) | one wall, a to b, facing outward on the right |
| `W.quad(u0, u1, z0, z1, tile, off, tint, stack, fit)` | facade patch (u = metres along the wall); `fit=True` maps U 0..1 for doors and banners |
| `W.box(u0, u1, z0, z1, o0, o1, swatch)` | canopy, fin or sign standing out of the wall |
| `B.poly(pts, z, tile, up)`, `B.ribbon(outer, inner, z, tile, up)` | horizontal surfaces |
| `mk.jitter(rng, lo, hi)` | grey tint for per-panel variation (tints only darken) |
| `mk.finish(B, name)` | one merged mesh with the one material |
| `mk.export_glb(obj, path)` | Draco glb; images point at `_shared` through a relative URI with `EXT_texture_webp` |
| `mk.budget(path, max_tris, max_bytes)` | returns `{triangles, bytes, bytes_with_texture, draw_calls, materials}`; asserts the limits |
| `mk.render_setup()`, `mk.render(path, cam, size)`, `mk.overview_cam(O, h)` | Cycles reference renders |
| `mk.fit_camera(world, px, size, guess)`, `mk.project(...)` | camera from point correspondences |

Run `python3 models/_tools/modelkit.py` to self-check the numpy parts (offset_ring, camera fit).

## Output layout (`models/<CODE>/`)

    build.py                 committed
    <CODE>.glb               committed (Draco, textures in ../_shared)
    meta.json                committed
    refpack/REFS.md          committed
    refpack/plans/*.png, outlines.json   committed
    refs/*.jpg, refs/SOURCES.md          committed (free licences only)
    renders/cmp_*.jpg, overview.jpg      committed (only cmps of committable photos)
    renders/*.png, renders/view_only/, refs/view_only/, *.blend   NOT committed

Add `models/<CODE>/.gitignore` with these lines:

    *.blend*
    renders/*.png
    renders/view_only/
    refs/view_only/

## meta.json schema (written by `mk.write_meta`)

| Key | Type | Meaning |
|---|---|---|
| `building` | str | building code |
| `centroid_latlon` | [lat, lon] | model origin on the map (from outlines.json) |
| `height_m` | float | top of the highest geometry above z = 0 |
| `triangles`, `bytes`, `bytes_with_texture`, `draw_calls`, `materials` | int | from `mk.budget` |
| `texture_px` | [[w, h], [w, h]] | base and MR sheet sizes |
| `trim` | str | trim sheet version |
| `refs` | int | number of committable reference photos |
| `osm` | str or null | OSM element of the footprint (ODbL) |
| extra keys | any | pass them as keyword arguments, e.g. `osm="way/270496858"`, `notes="..."` |

## Report back

Give triangles and bytes, the faces covered by photos, everything marked [inferred], any IoU
or placement warning, and any missing trim tile you had to fake.
