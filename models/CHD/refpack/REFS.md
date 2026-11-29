# CHD reference pack

Craigie Hall Block D (built 1965 as part of Calgary Hall, renamed 1987), University of
Calgary. The tall six-storey slab of the Craigie Hall complex (blocks C-G), between CHE (W)
and CHC (NE). Photo list with URLs and licences: `../refs/SOURCES.md`.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = centroid of the CHD plan outlines
(51.0764481, -114.1296185), z 0 = F01 floor. Block C uses the same convention (its own plan
centroid); CHC frame + (34.11, 27.93) = CHD frame. `build.py` lays geometry out in slab
coordinates u (along the slab, 29.5 deg N of E) and v (across, towards NNW).

## Footprint and placement

- Plan outlines F01-F06, P1 follow OSM way/4973053 (Craigie Hall, whole complex) within
  ~0.4 m on every CHD wall; no placement correction needed (plot in the gitignored work dir).
- Slab u -21.2..20.2, pier faces v -8.1 (SE) and 6.3 (NW) [plan F01/F04].
- West core u -25.65..-21.2, v -4.4..9.3, plus a NW bump to u -18.4 [plan F04, OSM].
  F01 vestibule v 9.3..12.3 on its NW side [plan F01; not in OSM].
- East end: glass stair u 20.2..24.66 on the SE face (v -7.0), stone core behind it to v 8.7
  [plan F01/F04, OSM]. F04-F06 extend over the CHC roof to u 28.1 (v -1.0..8.1) [plan F04-F06:
  31 m2 overlapping the CHC F01-F03 plans], and P1 covers u 20.2..28.1 [plan P1].

## Sibling boundaries

- CHE (W): CHE east wall at u -25.7..-25.8 (CHE plan outlines); CHD west face at u -25.65.
- CHC (NE): shared line from CHC's S corner to its W corner; CHC already moved its wall 5 cm
  inside, CHD's east face stays on or behind the original line (gap 5-20 cm). The F04-F06
  overhang starts at 13.45 m, 5 cm above CHC's 13.4 m coping; it does not reach CHC's white
  penthouse (v <= -1.9).
- RT link way/35961860 touches CHE/CHF, not CHD: nothing modelled. MFH owns the pedway at CHC.

## Heights

- F01-F03 4.35 m, matching CHC (CHD F04 sits at the CHC roof level) [inferred from the CHC
  fit and plan overlap]; F04-F06 3.7 m [inferred]; slab coping 25.4 m [seen ref1 fit, +/-1 m].
- P1 top 31.0 m [City 3D rooftop 1138.71 m over grade 1106.9-1108.8 m; seen ref1].
- West core 1 m above the slab coping [seen Esri, hero].
- Walls start at -0.5 m to hide the 1.9 m slope of the ground; B1 is not exposed in any photo.

## Faces

SE face (slab):
- Beige exposed-aggregate piers 1.6 m wide, 1.45 m window slots 0.35 m deep on a 3.05 m bay,
  one window per storey per slot, 12 slots [seen ref1, hero; plan saw-tooth].
- Projecting fascia over the pier tops [seen ref1, hero]; the bracket "teeth" under it are not
  modelled.
- Glass stair at the E end: dark glazing in stone frames, door at grade [seen ref1].
- Stone (split-face, warm grey) on the stair's E face above CHC [seen hero].

NW face (slab): same pier/slot facade, 11 slots [seen fl_5858424313 for the E part; W part
[inferred]]. NE core: stone with a full-height glass strip, rising into P1 [seen fl_5858424313].

E end: light-grey panelled F04-F06 overhang over CHC [seen ref1, hero]; its E and N faces
[inferred], no windows (stair and lift behind, plan F04).

W end: west core in beige precast [inferred: only its top is seen in the hero and Esri];
CHE covers most of its W face. F01 vestibule with a glazed NW front [inferred].

Roof: gravel [seen Esri]; the linear rooftop strip along the slab centre is not modelled.
P1: stone tower with a dark louvred box at its SW corner [seen ref1]; roof membrane [inferred].

## Cameras and comparisons

- ref1_jgcab: fitted on CHC's SE-face window columns (same points as models/CHC/build.py),
  rms 1.3 px. `renders/cmp_ref1_jgcab.jpg`.
- ref2_qyd_aerial: three fit attempts gave inconsistent cameras (too coarse, base hidden), so
  it is used for massing only and has no cmp.
- View-only photos (hero, Flickr) were compared by eye only; no view-only cmp was rendered.
