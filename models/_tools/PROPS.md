# Small models (propkit)

Cars, trees, street furniture and the C-Train: one editable `.blend` per family and three LOD
glbs per kind, instanced by the viewer. Worked example: `models/_vehicles/build_vehicles.py`
(kind `sedan`). Kit: `propkit.py` (pipeline, checks), `propshapes.py` (shape helpers), both on top
of `modelkit.py` (Builder, shared trim material, AO bake, Draco export, `mk.budget`).

## Contract (the viewer and other agents depend on it)

| Family | Folder | Build script | hi / md / lo triangles per instance |
|---|---|---|---|
| vehicles (parked cars) | `models/_vehicles/` | `build_vehicles.py` | 2000 / 350 / 40 |
| trees | `models/_trees/` | `build_trees.py` | 1500 / 400 / 80 |
| props (street furniture) | `models/_props/` | `build_props.py` | 1500 / 300 / 60 |
| details (lids, wall lights, bikes) | `models/_details/` | `build_details.py` | 600 / 150 / 40 |
| transit (C-Train car) | `models/_transit/` | `build_ctrain.py` | 14000 / 3000 / 500 |
| animals (lawn wildlife) | `models/_animals/` | `build_animals.py` | 800 / 350 / 150 |

- Per kind: `<kind>.glb` (hi), `<kind>_md.glb`, `<kind>_lo.glb`. Each is ONE mesh, ONE primitive,
  ONE material (modelkit's shared trim material, colours in vertex colour COLOR_0), Draco, at
  most 150 KB. `pk.check_glb` raises when a tier is over its budget.
- `<family>.blend`: a collection per kind with child collections `<kind>_hi`, `<kind>_md`,
  `<kind>_lo` (one object each); it opens with only `_hi` included. Committed; `*.blend1` and
  `*.blend@` are gitignored.
- `variants.json`, written from the build script's `VARIANTS`:
  `[{"kind": "sedan", "weight": 30, "paints": ["#f2f2f2", "#1e1f22"]}]`. `weight` = relative
  frequency (rare or easter-egg kinds <= 1); `paints` optional (omitted = no tint); trees may add
  `"scale": [min, max]`. Every built kind must be listed exactly once (`pk.check_variants`).
- Frame: Blender +X right, +Y back, +Z up, metres; origin on the ground at the footprint centre
  (`pk.check_frame`: lowest point z = 0, bbox centre within 15 % of the size); the front points
  -Y (three.js +z). Exception: a C-Train car lies along +X. Kinds passed as `pk.run(..., pivots=...)`
  keep their origin at a pivot (a pole under a lamp arm or flag, another model's origin) and skip the centre test.
- Vehicles: the paint is the near-white `white` swatch with no tint; the viewer multiplies the
  whole model by the instance colour, so glass, tyres and trim must be dark to stay dark.
  Fixed-livery kinds (bus, taxi) are coloured in the model and use a white instance colour
  (`paints` omitted).
- `renders/overview.png`: contact sheet, a block per kind (hi, md, lo left to right), small kinds in front. Commit it.

## Run

    ROOT=$(git rev-parse --show-toplevel)
    flatpak run org.blender.Blender -b --factory-startup --python "$ROOT/models/_vehicles/build_vehicles.py"
    python3 $ROOT/models/_tools/propkit.py          # kit self-check, no Blender

~20 s per family. Prints `PROPKIT <family> {"<kind>": {"hi": [tris, bytes], ...}}`. Blender is a
flatpak with a private `/tmp`: keep every file under `/home` and pass absolute paths.

## Tiers (tags)

A kind function `draw(P)` is called once per tier; it draws into `P.<tag>` (mk.Builders). Tags the
tier does not draw go to a scratch builder and are thrown away.

| Tag | Drawn in | Use for |
|---|---|---|
| `lo` | lo, md, hi | parts good enough at every distance |
| `md` | md, hi | the shaped body, the trunk and crown |
| `hi` | hi | lights, mirrors, hubs, small trims, round wheels |
| `lo_only` | lo | the crude stand-in for the whole thing |
| `md_only` | md | a cheap version of a part that `hi` redraws finer (8-gon wheel -> 10-gon) |

No two faces in one tier may share a plane: lay details on a face with `ps.patch(..., off=0.004)`
or start them 3-5 mm proud. Skip faces nobody can see (tyre tread inside the body, undersides on
the ground) with a look function returning `None`.

## Add a kind

1. Write `def mykind(P):` in the family build script with `propshapes` (`import propshapes as ps`):
   `ps.solid(B, rings, look, caps)` (loft through stacked loops), `ps.box`, `ps.cyl` (vertical),
   `ps.xcyl` (along X: wheels), `ps.tube` (square tube on a path), `ps.circle`, `ps.face`,
   `ps.patch` (lifted sub-quad of a face). A look is `(swatch, srgb tint)` or `f(k, i) -> look | None`
   per face (segment k, ring edge i; caps i = -1). Swatches: `white`, `metal_light`, `grey_mid`,
   `grey_dark`, `glass_black`, `cream`, `concrete`, `brick` (`models/_shared/facade_trim.json`);
   tints only darken.
2. Add it to `KINDS` and `VARIANTS`, run the build, open `renders/overview.png`.
3. QA gate (blender-asset-qa) on each tier, e.g. for `sedan_md`:

       S=<blender-asset-qa skill dir>/scripts
       flatpak run org.blender.Blender -b $ROOT/models/_vehicles/vehicles.blend --python-expr \
         "import bpy;[setattr(l,'exclude',not l.name.endswith('_md')) for k in bpy.context.view_layer.layer_collection.children for l in k.children]" \
         -P $S/qa_check.py -- --objects sedan_md --profile game

   Expected and accepted: `zero-area UV faces` (swatch faces map to one texel by design) and
   `floating` decals lifted 3-5 mm (lights, grilles, rockers). Fix everything else.

Quick look at some kinds: set `PK_ONLY=sedan,pickup` (flatpak: `--env=PK_ONLY=...`). It writes only their glbs and a front and a back
close-up of each tier to `renders/view_only/`, not `variants.json`, the `.blend` or the overview. Finish with a full run.

Views at other angles: write a throwaway script under `<family>/renders/view_only/` (gitignored)
that includes all collections and calls `mk.render_setup()` and `mk.render(...)`.
