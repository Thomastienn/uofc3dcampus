# Campus structures: brief for every subagent

Goal: model the non-building structures of the University of Calgary main campus (bridges,
skybridges, artwork, canopies, sports equipment, street furniture) so people recognise places
and can find their way. Match real life as closely as the budget allows.

## Where to work

- `ROOT=/home/thomas/CodeBase/campusfinder-structures` (git worktree, branch `feat/structures`).
  Work only here. Never touch `/home/thomas/CodeBase/campusfinder` or any other worktree.
- `models/_tools/TEMPLATE.md` is the model recipe. Its `ROOT=` line is wrong: use the path above.
- Do not commit, push, or change branches. The manager commits.
- Do not edit `models/_shared/` or `models/_tools/`. If the trim sheet lacks a swatch you need,
  use the closest one and say so in your report.
- Do not edit `viewer/` or `scripts/` unless your task says so.
- Other subagents work in parallel in other `models/<CODE>/` folders. Touch only your own.

## Scope

- Core main campus only: inside OSM `way/4814074` and east of the cut: **lon -114.1412 south of
  lat 51.0797, lon -114.1405 north of it**. The cut drops University District (houses, condos,
  Alberta Children's Hospital, Alt Hotel) but keeps the athletic fields and Grounds yard.
- Structures only. Missing buildings (residence halls, GeoSensorWeb Lab) are out of scope.
- `models/_structures/osm_inventory.json` is an Overpass dump (tags, center, bounds) of every
  candidate feature on campus. Fetch full geometry from Overpass when you need it
  (`scripts/fetch_osm.py` has an `overpass()` helper with retries; the public server often 502s,
  so back off and retry).

## Codes (folder name = code = `building` in meta.json)

| Prefix | Kind |
|---|---|
| `BR_<SLUG>` | skybridge, footbridge, covered walkway |
| `ART_<SLUG>` | artwork, memorial, monument, landmark sign |
| `STR_<SLUG>` | canopy, roof, shelter, vent shaft, hut, shed |
| `SPT_<SLUG>` | sports site (goals, nets, fences, lights, bleachers) |
| `PROP_<TYPE>` | street furniture, one shared model in `models/_props/`, instanced |

SLUG: short upper-case ASCII, `_` between words (e.g. `ART_PRAIRIE_CHICKEN`, `BR_ICT_ES`).
Put `name` and `osm` in meta.json.

## Reference photos

- Search the web (Wikimedia Commons, Mapillary, UCalgary pages, news, Flickr, Street View).
- Free licences (CC0, CC BY, CC BY-SA, public domain, incl. Mapillary) go in `refs/`, downscaled
  to 768 px, listed in `refs/SOURCES.md`.
- Anything else goes in `refs/view_only/` (gitignored): look and measure only, never commit, never
  commit a cmp made from one (use `renders/view_only/`).
- Write `refpack/REFS.md`, marking each detail [seen], [osm] or [inferred].
- Size: OSM bounds, aerial imagery, and known objects in photos (people ~1.7 m, doors ~2.1 m).

## Blender

- Headless only: `flatpak run org.blender.Blender -b ...` (see TEMPLATE.md step 4).
- **Never use the Blender MCP tools.** One GUI is shared, and parallel agents would clash.
- Blender is a flatpak with a private `/tmp`: keep every file under `/home`.

## Done means

1. `models/<CODE>/` has `build.py`, `<CODE>.glb`, `meta.json`, `.gitignore`, `refpack/REFS.md`,
   `refs/SOURCES.md`, `renders/overview.jpg`.
2. `mk.budget` passes. A structure is small: aim for 50-1500 triangles.
3. `cd $ROOT/viewer && node bake/models.ts && npm test` passes.
4. Report: codes made, triangles/bytes each, what is [inferred], items skipped and why, missing swatches.

Parallel agents share `data/models/`. If `node bake/models.ts` or `npm test` fails on another agent's
folder (not yours), wait a minute and rerun; do not edit their folder.
