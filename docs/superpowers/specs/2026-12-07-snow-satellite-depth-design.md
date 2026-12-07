# Satellite-Guided Snow Depth & Drift Relief Design

**Date:** 2026-12-07
**Branch / Worktree:** `feat/snow-satellite-depth` (`../campusfinder-snow-sat`)
**Status:** Approved for worktree implementation (hold merge to `main` pending user visual approval in dev server)

## Problem

In mid-winter (`lifeSnow = 1.0`, Nov 22 – Feb 12 and Winter preset), `viewer/src/life/winter/snow.ts` clamps `lifeSnowK` to `1.0` across all soft ground (`lifeIsSoft(lifeBase) > 0.5`, covering campus lawns/woods/pitches and the entire outer `hills` mesh). `viewer/src/life/nature/grass.ts` skips sampling `cfSatMap` whenever `lifeSnowK >= 0.999`, and `snow.ts` overwrites `diffuseColor.rgb` with flat `vec3(0.86, 0.9, 0.97)`. This erases the Esri satellite imagery under a featureless white sheet.

## Goal

Keep winter unmistakably snowy (Balanced Calgary winter) while preserving satellite ground detail and adding perceived snow depth (thin frost/dusting vs heavy wind-sculpted drifts) on both unlit `medium` and lit `high` quality levels, with zero extra downloads, textures, or offline bake steps.

## Architecture

### 1. Single-Sample Satellite Handoff (`grass.ts` -> `snow.ts`)

- In `viewer/src/life/nature/grass.ts`, declare local fragment variables `vec3 cfSatRaw = vec3(0.0); float cfSatK = 0.0;` inside `#ifdef GROUND` before the snow guard.
- Guard the `grass.ts` soft-ground block with `if (lifeSnowK < 0.999 || cfSatOn > 0.5)` instead of `if (lifeSnowK < 0.999)`.
  - When `cfSatOn < 0.5` (`low` quality or Satellite switch off): behavior and early-out are unchanged.
  - When `cfSatOn > 0.5` (`medium` / `high`): sample `cfSatMap` once, store linear sample in `cfSatRaw` and edge fade in `cfSatK`, apply `cfSatSeason` to `diffuseColor.rgb`, and skip close-up blade noise (`fine`) and dandelions when `lifeSnowK >= 0.99`.
- `snow.ts` consumes `cfSatRaw` and `cfSatK` before `#include <emissivemap_fragment>`, avoiding any second `cfSatMap` fetch.
- OSM paved roads, paths, plazas, water (`lifeIsSoft == 0`) and building roofs (`!GROUND`) keep their existing snow logic unchanged.

### 2. Per-Pixel Snow Depth Model (`viewer/src/life/winter/snowDepth.ts`)

New pure module with 1:1 TypeScript functions and GLSL helpers (`SNOW_DEPTH_GLSL`):

- **Surface receptivity `snowHold(sat)` (`0.28..1.0`):**
  Derived from raw linear satellite RGB `sat` (before `cfSatSeason` shifts greens to straw), calibrated to Esri Calgary imagery percentiles:
  - `luma = dot(sat, vec3(0.2126, 0.7152, 0.0722))`
  - `relG = (sat.g - max(sat.r, sat.b)) / (luma + 0.02)`
  - `open = smoothstep(0.03, 0.10, luma)` (separates deep canopy/building shadows from open sunlit ground)
  - `lawn = smoothstep(0.06, 0.20, relG)` (turf, yards, parks -> `1.0` where open)
  - `road = (1.0 - smoothstep(0.02, 0.08, relG)) * smoothstep(0.035, 0.075, luma) * (1.0 - smoothstep(0.15, 0.25, luma))` (neutral asphalt roads & driveways; excludes pitch-black tree shadows)
  - `hold = mix(0.68, 1.0, lawn * open) * mix(0.68, 1.0, open) * mix(1.0, 0.48, road)`
    - Open lawns/yards: `~1.0` (deep drifts)
    - Bright roofs/concrete pads: `~0.68` (medium blanket)
    - Summer tree/building shadows: `~0.46–0.58` (stays snow-covered in cool shadow instead of punching bare black-green holes)
    - Unmapped neighborhood asphalt/driveways: `~0.33` (thin salted dusting, clearly readable)

- **Terrain slope & chinook aspect (`wn` = world normal):**
  - `steep = smoothstep(0.025, 0.18, 1.0 - wn.y)` sheds snow on embankments/hillsides (`-0.36 * steep`).
  - `aspect = clamp(-wn.z * 0.9, -0.18, 0.18)` thins south-facing (`+z`) sun-warmed slopes and deepens north-facing (`-z`) shaded drifts.

- **Wind-aligned drift field (`drift` in `0..1`):**
  Uses existing `lifeN` 2-channel tiling noise in Calgary's westerly wind frame (`mat2(0.92, -0.39, 0.39, 0.92)`):
  - Macro cover wave (`~180 m`), wind-elongated drifts (`~42 m x 16 m`), medium breakup (`~9 m`).

- **Continuous depth:**
  `depth = clamp(lifeSnow * hold * (0.60 + 0.74 * drift) + lifeSnow * (aspect - 0.36 * steep), 0.0, 1.0)`

### 3. Depth Shading & Directional Drift Relief

- **Sun-aligned drift slope (`slopeSun` in `-1..1`):**
  One extra `lifeN` tap shifted `2.4 m` along horizontal sun direction `lifeSnowSun` (updated in `snow.ts` from `sunAt(lookDate())`, falling back to `(-0.83, 0.55)` at night).
  - Sunlit crests (`slopeSun < 0`): bright crisp snow (`vec3(0.96, 0.97, 1.00)`).
  - Leeward troughs (`slopeSun > 0`): cool sky-blue shadow (`vec3(0.64, 0.74, 0.90)`), weighted by `smoothstep(0.25, 0.95, depth)` so thin frost stays flat and heavy drifts look volumetric on both unlit `medium` and lit `high`.
- **Satellite luminance emboss:**
  Subtle `clamp((luma - 0.14) * 0.75, -0.07, 0.06) * (1.0 - 0.45 * depth)` modulates `snowCol` so dark boundaries and terrain contours stay gently legible beneath medium-heavy snow.
- **3-stage thickness blend:**
  - `cover = smoothstep(0.04, 0.92, depth) * 0.94`
  - Thin frost cooling on exposed satellite ground (`frost = smoothstep(0.05, 0.55, depth) * (1.0 - cover)`) shifts exposed roads/roofs/shadows cool and desaturated so leftover summer green never peeks through winter snow.
- **Lit normal nudge (`#ifdef LIT` on `high`):**
  Subtle view-space normal tilt from the drift gradient (`0.18 * reliefW`) lets dynamic sun lighting accentuate drift contours.
- **Border & vector continuity:**
  Across the 4% satellite border (`0 < cfSatK < 1`), blend smoothly between vector snow output (also given subtle drift crest/trough shading on soft ground) and satellite-depth snow output.

## Testing & Verification

1. Unit tests (`viewer/src/life/winter/snowDepth.test.ts`) testing `snowHold`, `snowDepth`, and `shadeSnow`:
   - `lifeSnow = 0` yields `depth = 0` and exact original ground color.
   - Peak winter receptivity ordering: open lawn > bright roof > asphalt road & deep shadow.
   - Terrain modifiers: north-facing flat > south-facing slope > steep embankment.
   - Seasonal progression: early winter (`0.25`) lightly dusts lawns while keeping roads nearly bare; mid-winter (`1.0`) creates deep lawn drifts while preserving road/shadow readability.
   - Relief shading: leeward drift trough is darker and bluer than sunlit crest, and relief vanishes when `depth` is near zero.
2. Full test suite (`npm test` including `folders.test.ts` and `budget.test.ts`), `npx tsc --noEmit`, `npm run build`.
3. Visual verification in worktree dev server via `shot.sh` across `high` and `medium`, peak winter (`01-13`), early/late winter (`11-12`, `03-25`), and summer (`07-15`), plus user preview in dev server before any merge.
