# Remodel recipe (archkit)

Rebuild one building `<CODE>` with real depth (recessed windows, mullions, piers, canopies,
parapets, rooftop units) and shared PBR materials, in three LOD tiers. Work only in
`models/<CODE>/`. Never edit `models/_shared/` or `models/_tools/`: if a helper or material is
missing, fake it with what exists and say so in your report.

Read `models/_tools/TEMPLATE.md` for the parts that do not change: licence rules, **Frames**,
step 1 (plans/outlines), step 2 (references, REFS.md), step 5 (camera fits) and step 6 (cmp.sh).
This file replaces its budget, trim sheet, build and output sections.

## Budgets (checked by `ak.budget`; the build raises when over)

| Tier | File | Triangles | Materials (= draw calls) | Contents |
|---|---|---|---|---|
| hi | `<CODE>.glb` (viewer default) | 30 000 | 8 | everything |
| md | `<CODE>_md.glb` | 12 000 | 8 | massing, roofs, facade relief |
| lo | `<CODE>_lo.glb` | 3 000 | 3 | massing, roofs, flat facades |

Every glb is at most 400 KB (Draco). Pick at most 8 library materials per building; map the
extras to 3 for lo with `LO_MERGE` (e.g. coping and spandrel onto wall and glass).

## Build

    ROOT=<your worktree root>
    cp $ROOT/models/_tools/archkit_template.py $ROOT/models/<CODE>/build.py      # then edit BUILD
    flatpak run org.blender.Blender -b --factory-startup --python-expr \
      "import runpy; print(runpy.run_path('$ROOT/models/<CODE>/build.py')['main']())"

Blender is a flatpak with a private `/tmp`: keep every file under `/home`, use absolute paths.
The MCP tool `mcp__blender__execute_blender_code_for_cli` also works with the same `runpy` line.
A run takes about 10-30 s. It writes `<CODE>.blend` (editable source, committed), the three glbs,
`meta.json` and `renders/overview.png` (hi tier, plus one png per `CAMERAS` entry).
Downscale any png to 768 px before you look at it (`magick in.png -resize 768x768\> out.png`).
To check lo/md, open the .blend and call `ak.show_tier("lo")` before `mk.render(...)`.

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

## API (`import archkit as ak`, geometry from `archgeo.py`)

Rings are CCW `(x, y)` lists (`mk.ring(outlines["osm_footprint"])`). `w = ak.walls(ring)[i]`
runs from vertex i to i+1 and faces out on its right; u = metres along it, o = metres out
(negative = into the building), z = height.

| Call | Does (default tag) |
|---|---|
| `K = ak.Kit()`; `K.tint[mat] = (r, g, b)` | geometry store; per-building darkening of one material |
| `ak.spaced(L, width, pitch, margin)`, `ak.rows(z0, n, storey, sill, head)`, `ak.grid(cols, rows, mat)` | window positions |
| `ak.punched(K, w, z0, z1, mat, openings, glass, depth, mullion, frame, sill, u0, u1, mtag)` | wall with recessed openings `(u0, u1, z0, z1[, mat])`; doors are openings from z0 (lo_only bands, md holes/reveals/glass/mullions, hi sills; `mtag="hi"` moves mullions to hi when md is tight) |
| `ak.ribbon(K, w, z0, z1, mat, bands, glass, margin, mullion)` | strip windows |
| `ak.curtain(K, w, z0, z1, glass, frame, u0, u1, mullion, transoms, spandrels, bar)` | glass (lo) + mullion/transom bars (md) |
| `w.quad(K, tag, mat, u0, u1, z0, z1, o)` | flat facade patch (blank walls: tag `lo`) |
| `w.box(K, tag, mat, u0, u1, z0, z1, o0, o1, back, bottom)` | any box out of the wall |
| `ak.piers(K, w, us, width, z0, z1, depth, mat)` | piers/pilasters (md); thin + `tag="hi"` = fins |
| `ak.band(K, w, z0, z1, depth, mat, u0, u1)` | spandrel band, cornice (md); repeat thin ones for louvres |
| `ak.canopy(K, w, u0, u1, z, out, mat, thick, soffit)` | canopy/overhang (hi) |
| `ak.prism(K, ring, z0, z1, side, top, tag)` | massing, penthouse (lo); rooftop unit with `tag="hi"` |
| `ak.slab(K, ring, z0, z1, mat, soffit)` | overhanging roof or floor plate (lo) |
| `ak.parapet(K, ring, z_roof, h, mat, coping, roof, t)` | inner face, coping with lip, roof (lo); facades must reach z_roof + h |
| `K.poly(tag, mat, ring, z)` | flat roof or terrace |
| `ak.pitched(K, ring4, z, rise, mat, end, hip)` | gable/hip roof on 4 corners (lo) |
| `ak.skylight(K, ring, z, curb, glass, curb_mat, rise)` | flat or pyramid skylight (hi) |
| `ak.stairs(K, w, u0, u1, z0, z1, n, mat, run)`, `ak.railing(K, pts, z, mat, h, post)` | hi |
| `ak.run(K, code, out, outlines, refs, lo_merge, cameras)` | the pipeline; returns meta |

`mk.rect`, `mk.offset_ring`, `mk.load_outlines`, `mk.fit_camera`, `mk.render` are unchanged
(TEMPLATE.md cheat sheet). `python3 models/_tools/archgeo.py` self-checks the geometry.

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

A material name means the same factors in every building (the viewer shares it). To shift a
colour for one building, use `K.tint[mat]`: a vertex-colour multiplier, so it can only darken.
It shares COLOR_0 with the baked ambient occlusion. Never create new materials in build.py.

## Output (`models/<CODE>/`)

Commit `build.py`, `<CODE>.blend`, `<CODE>.glb`, `<CODE>_md.glb`, `<CODE>_lo.glb`, `meta.json`,
`refpack/`, free-licence `refs/`, `renders/overview.jpg` and cmp jpgs. `meta.json` keeps the
TEMPLATE.md keys (triangles/bytes are the hi tier), plus `materials` (names), `lods.md`, `lods.lo`.
`models/<CODE>/.gitignore` (replace an old `*.blend*` line, it would hide the .blend):

    *.blend1
    renders/*.png
    renders/view_only/
    refs/view_only/

## Report back

Triangles and bytes per tier, materials used, faces covered by photos, everything [inferred],
any IoU or placement warning, and any helper or material you lacked.
