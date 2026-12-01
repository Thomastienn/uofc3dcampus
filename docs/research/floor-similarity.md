# Floor geometry similarity per building

Research note for campusfinder (UCalgary main campus only).
Question: could a "scan around with the phone camera and match the room shape against our floor plans"
feature tell floors of the same building apart? Methods like F3Loc, LaLaLoc and LASER match observed
geometry to a 2D plan. If floors are near-identical, geometry cannot pick the floor and only reading
room-number signs could. This note measures how similar each floor is to the other floors, using our
own plan data. It builds no feature.

Measured 2026-12-01 on `main` at `b5dd042`. Script: `scripts/floor_similarity.py`.

## Verdict

- **Not worth prototyping as a campus-wide floor detector.** Across 45 main-campus buildings
  (272 floors, 29 352 sample locations), only **26 %** of locations are geometrically unique against the
  other floors once a 1 m observation error is allowed. In the towers and the large teaching blocks
  (EDT, SS, MT, CHD, CCIT, MS, SB, ICT, ES) it is **2–18 %**.
- Every simplification here favours uniqueness (perfect observation, known heading, ±3 m position
  search only), so real numbers would be worse.
- Geometry does separate floors only where floor footprints differ: small, low buildings (RT, RC, CC,
  DC, MH, ST: 79–98 % unique), and basements, penthouses and ground floors of tall buildings (for example
  ICT/F01 67 %, SB/FP1 93 %, ENG/FB2 72 %). These are the floors people can usually guess anyway.
- If camera work goes ahead, room-number sign reading is the input that separates floors. Plan-geometry
  matching is at best useful for x-y position on an already known floor; this study did not measure that.

## Data and frame

- Walls per floor are the walls the viewer extrudes (`viewer/src/campus/building.ts`, `bakeBuilding`):
  - vector pages: edges of every non-corridor `Space.polygon` plus the `floor_outline` feature rings;
  - raster pages (ENE, HNSC, MT, MTH): the traced `Floor.walls` segments.
- Page points go to world metres with each floor's entry in `data/layout.json`:
  `world = origin + R(rot) * pt * mpp` (`viewer/src/geometry.ts`). `scripts/build_layout.py` fits every
  floor of a building into one frame by matching stair shafts across floors (`STAIR_KEY`), so floors of a
  building share a frame. Its stair-fit residual (`residualM`) is under 0.5 m for every building here
  except **KNA (1.64 m)**.
- Alignment check: for each pair of adjacent floors, the script searched shifts within ±5 m for a better
  global IoU. A pair is flagged when a shift of 1.5 m or more raises IoU by more than 0.1. Only **RT
  F02/F03** was flagged (0.01 → 0.12 at 4.1 m, two small and different floors). Overlay images of RC, DC,
  KNA, RT and EDT confirmed that shared cores and shells line up; KNA shows small offsets that match its
  residual.
- Building set: buildings in `layout.json` component 0 (the connected main campus), plus buildings whose
  OSM footprint is inside the core main campus box (`in_core` from `scripts/fetch_osm.py`, latitude
  51.072–51.0835). This adds CC, DC, EEEL, HNSC, HP, MEB, MTH and SH. It drops Foothills (HMRB, HRIC, HSC,
  CWPH, CSB), Spy Hill, the observatory, downtown, research park buildings and CDC/PP. Single-floor
  buildings (CSSH, GR, TRB) have nothing to compare. No floor had fewer than 20 wall segments, so none was
  skipped.

## Method

1. Rasterise each floor's walls to a 1 m grid shared by all floors of the building. Main run: no
   dilation, so the 1 m cell is the tolerance (about ±0.5 m). Sensitivity run: 3×3 dilation (about ±1 m).
2. **Global IoU**: wall-cell IoU between every pair of floors, at zero shift.
3. **Local measure** (what a camera sees, about 7 m each way):
   - Sample points: navigation-graph `corridor` and `space` nodes of the floor (`data/graph/<B>.json`),
     thinned to one per 2 m cell, at most 200 per floor (seeded random).
   - Window: 15 m × 15 m of wall raster centred on the point. Windows with fewer than 5 % wall cells are
     "featureless" and left out (147 of 29 499, 0.5 %).
   - Each other floor: IoU of the window against the same place on that floor, at zero shift ("same") and
     at the best shift within ±3 m in 1 m steps ("near", for rough position knowledge).
   - Heading is assumed known (no rotation search). The search covers only ±3 m, not the whole floor.
4. **Uniqueness criteria** for a location (higher = easier to tell the floor):
   - **Noise baseline (main criterion)**: the location is unique if every other floor's best "near" IoU is
     lower than the true floor's own IoU when the window is off by 1 m (mean of the four 1-cell shifts).
     A matcher with about 1 m of pose or depth error scores the true floor at roughly this level, so a
     wrong floor scoring higher is a confusion. The median of this self-IoU is 0.44 over all samples.
   - **Fixed thresholds**: unique if no other floor reaches IoU t, for t = 0.5, 0.6, 0.7. These are
     optimistic: with a 1 m error even the true floor usually scores below 0.6.
5. "Most-confusable pair": the floor pair with the highest global IoU, and the pair (A→B) where floor B
   matches the largest share of floor A's locations ("near", t = 0.6).

## Overall results (sample-weighted over all buildings)

| Criterion | ±0.5 m (main) | ±1 m (dilated) |
|---|---|---|
| Unique vs 1 m-noise baseline | **25.5 %** | 52.1 % |
| Unique, t = 0.5, same place | 42.3 % | 7.2 % |
| Unique, t = 0.5, ±3 m | 38.3 % | 4.5 % |
| Unique, t = 0.6, same place | 59.3 % | 11.7 % |
| Unique, t = 0.6, ±3 m | 57.5 % | 7.6 % |
| Unique, t = 0.7, same place | 72.4 % | 20.5 % |
| Unique, t = 0.7, ±3 m | 71.6 % | 14.4 % |

Fixed thresholds swing from 4 % to 72 % with tolerance and threshold, so on their own they do not settle
the question. The noise-baseline criterion compares each wrong floor to the right one under the same
error. It is the number to use. Under the ±1 m dilation, a 1 m self-shift costs little, so that baseline
becomes lenient (52 %). Even then the fixed-threshold numbers collapse below 21 %.

In the towers, the median best wrong-floor IoU per location is 0.76 to 0.80 (SS 0.77, MT 0.76,
EDT 0.80, MS 0.76). The true floor with a 1 m error scores a median of 0.46 to 0.58 there. A wrong floor
usually beats the right one with a small pose error.

## Per-building table

Sorted by noise-baseline uniqueness. "Unique" = % of non-featureless sample locations. ±0.5 m tolerance
unless the column says otherwise.

| Building | Floors | Walls | Mean global IoU | Unique vs 1 m noise | Unique t=0.6 ±3 m | Unique t=0.6 ±3 m, ±1 m tol. | Most similar pair (global IoU) | Most confused locally (share of A matched by B) |
|---|---|---|---|---|---|---|---|---|
| RT | 3 | vector | 0.05 | 98 | 100 | 75 | F01/F02 (0.12) | none (0 %) |
| RC | 3 | vector | 0.09 | 95 | 100 | 75 | FB1/F01 (0.18) | none (0 %) |
| CC | 2 | vector | 0.09 | 92 | 98 | 79 | FB1/F01 (0.09) | F01→FB1 (2 %) |
| DC | 3 | vector | 0.11 | 90 | 100 | 27 | FB1/F01 (0.27) | none (0 %) |
| MH | 5 | vector | 0.13 | 82 | 99 | 19 | F02/F03 (0.32) | F03→F02 (2 %) |
| ST | 2 | vector | 0.28 | 79 | 100 | 37 | FB1/F01 (0.28) | FB1→F01 (1 %) |
| TI | 4 | vector | 0.16 | 65 | 99 | 11 | F01/F02 (0.40) | F01→F02 (1 %) |
| HP | 3 | vector | 0.34 | 62 | 87 | 37 | F01/F02 (0.51) | F02→F01 (15 %) |
| OO | 3 | vector | 0.17 | 60 | 95 | 21 | F01/F02 (0.30) | F01→FB1 (7 %) |
| MSC | 5 | vector | 0.21 | 58 | 98 | 6 | F02/F03 (0.36) | F03→F02 (6 %) |
| ENE | 4 | raster | 0.27 | 50 | 78 | 34 | F1/F3 (0.36) | F3→F1 (39 %) |
| MTH | 4 | raster | 0.33 | 50 | 80 | 22 | F2/F3 (0.40) | F3→F2 (35 %) |
| EDC | 5 | vector | 0.18 | 49 | 93 | 1 | F02/F03 (0.43) | F04→F03 (100 %) |
| KNA | 3 | vector | 0.19 | 48 | 92 | 39 | F01/F02 (0.21) | F02→F01 (16 %) |
| CHG | 3 | vector | 0.31 | 45 | 86 | 1 | F01/F02 (0.53) | FB1→F01 (17 %) |
| KNB | 5 | vector | 0.15 | 44 | 90 | 9 | F01/F02 (0.32) | F04→F02 (30 %) |
| MFH | 7 | vector | 0.24 | 41 | 82 | 18 | F03/F04 (0.44) | FB1→FB2 (37 %) |
| AB | 7 | vector | 0.25 | 40 | 80 | 19 | F02/F05 (0.58) | F02→F03 (100 %) |
| ENC | 6 | vector | 0.30 | 34 | 72 | 11 | F03/F04 (0.88) | F03→F04 (94 %) |
| ENF | 6 | vector | 0.34 | 32 | 78 | 1 | F01/F03 (0.55) | F03→F02 (26 %) |
| PF | 5 | vector | 0.24 | 26 | 74 | 2 | F03/F04 (0.41) | F04→F03 (36 %) |
| AD | 3 | vector | 0.45 | 24 | 79 | 3 | F01/F02 (0.52) | F02→F01 (29 %) |
| SH | 4 | vector | 0.48 | 22 | 60 | 2 | F03/F04 (0.57) | F04→F02 (48 %) |
| ENA | 6 | vector | 0.33 | 22 | 70 | 8 | F01/F02 (0.54) | F04→F02 (50 %) |
| TFDL | 8 | vector | 0.26 | 21 | 73 | 4 | F03/F04 (0.51) | F06→F03 (32 %) |
| MEB | 8 | vector | 0.28 | 21 | 36 | 17 | F03/F04 (0.91) | F03→F04 (100 %) |
| HNSC | 4 | raster | 0.52 | 20 | 46 | 0 | F3/F4 (0.63) | F4→F3 (53 %) |
| SA | 4 | vector | 0.33 | 19 | 70 | 4 | F01/F02 (0.58) | F02→F01 (40 %) |
| ICT | 9 | vector | 0.34 | 18 | 34 | 4 | F05/F07 (0.78) | F05→F07 (84 %) |
| SB | 10 | vector | 0.29 | 18 | 37 | 6 | F02/F04 (0.88) | F02→F04 (100 %) |
| EEEL | 7 | vector | 0.29 | 18 | 58 | 4 | F02/F03 (0.62) | F02→F03 (52 %) |
| END | 5 | vector | 0.42 | 17 | 73 | 1 | F01/F03 (0.63) | FB2→FB1 (75 %) |
| BI | 8 | vector | 0.32 | 16 | 67 | 1 | F03/F04 (0.54) | F04→F03 (37 %) |
| ES | 13 | vector | 0.33 | 15 | 51 | 1 | F04/F08 (0.65) | F08→F04 (64 %) |
| ENG | 6 | vector | 0.26 | 13 | 48 | 6 | F03/F04 (0.67) | F04→F03 (78 %) |
| ENB | 6 | vector | 0.42 | 12 | 58 | 1 | F01/F03 (0.65) | F03→F01 (68 %) |
| CHC | 4 | vector | 0.43 | 8 | 48 | 3 | FB1/F02 (0.50) | F02→F01 (54 %) |
| MS | 11 | vector | 0.36 | 7 | 25 | 4 | F03/F05 (0.81) | FP1→FP2 (100 %) |
| CCIT | 6 | vector | 0.32 | 6 | 29 | 1 | F01/F02 (0.63) | F01→F02 (85 %) |
| MT | 17 | raster | 0.57 | 5 | 21 | 0 | F09/F10 (0.84) | F08→F09 (100 %) |
| CHE | 4 | vector | 0.38 | 3 | 61 | 1 | F01/F02 (0.59) | F01→F02 (40 %) |
| EDT | 16 | vector | 0.59 | 3 | 13 | 0 | F07/F10 (0.99) | F04→F12 (100 %) |
| CHD | 8 | vector | 0.42 | 2 | 29 | 0 | F04/F05 (0.71) | F04→F05 (93 %) |
| SS | 16 | vector | 0.54 | 2 | 15 | 0 | F06/F09 (0.91) | F06→F09 (100 %) |
| CHF | 3 | vector | 0.54 | 2 | 66 | 0 | F01/F02 (0.60) | F02→F01 (40 %) |

Floors that stand out inside ambiguous buildings (noise-baseline uniqueness ≥ 60 % while their building
is under 30 %): ICT/F01 (67 %, 200 samples), ENG/FB2 (72 %), EEEL/FP1 (62 %), ES/FP1 (71 %), SB/FP1 (93 %),
PF/FB1, TFDL/FP1 (88 %, 9 samples each), plus several penthouse or mezzanine floors with only 2–4 samples.

## Caveats

- **Plan-vs-plan is a best case.** The "observation" is the plan itself, so there is no depth noise, no
  clutter and no missing walls. Heading is known and the position search is only ±3 m. A whole-floor
  search, unknown heading or real sensor noise all make floors more confusable. Read the uniqueness
  numbers as upper bounds.
- **The window sees through walls.** A 15 m window includes walls a camera cannot see from the point.
  Real views carry less information, which again lowers uniqueness.
- **The plans omit what might differ in reality**: furniture, door positions (room polygons have no
  openings), glazing, signage and finishes. Real floors may differ more than the plans show, but not in
  any data we hold.
- **Different footprints drive the high scores.** RT, RC, CC, DC and MH score high mostly because each
  floor covers a different area. A point outside another floor's footprint matches nothing there, so it
  counts as unique. That is a real signal. It also means "unique" often reduces to "this area exists
  only on one floor", which a coarse position fix could tell as well.
- **Data quality**:
  - Raster-traced floors (ENE, HNSC, MT, MTH) have noisier, partly broken walls.
  - KNA's stair-fit residual is 1.6 m, so some of its low IoU may be misalignment.
  - RT F02/F03 is the only pair flagged by the shift check.
  - Some floors have 1–4 samples (penthouses, mezzanines, CC/FB1), so their percentages are noisy.
  - Near-identical pages (EDT F07/F10 IoU 0.99, SS F06/F09 0.91, MEB F03/F04 0.91) look like true
    typical floors. They were not checked against the PDFs.
- Only floors present in `data/layout.json` are counted. Corridors are not walled (as in the viewer);
  corridor sides come from the room polygons next to them.

## Reproduce

`data/graph/` must exist (built by `scripts/build_graph.py`). Run single-threaded under a memory cap:

```sh
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1
systemd-run --user --scope -q -p MemoryMax=3G -p CPUQuota=200% nice -n 19 timeout 900 \
  python3 scripts/floor_similarity.py /tmp/opencode/floorsim 0 AB AD BI CC CCIT CHC CHD CHE CHF CHG DC \
  EDC EDT EEEL ENA ENB ENC END ENE ENF ENG ES HNSC HP ICT KNA KNB MEB MFH MH MS MSC MT MTH OO PF RC RT SA \
  SB SH SS ST TFDL TI
```

Use `1` instead of `0` for the ±1 m run. All 45 buildings take about 15 s per run, with a peak RSS of
118 MB. The script loads one building at a time.
