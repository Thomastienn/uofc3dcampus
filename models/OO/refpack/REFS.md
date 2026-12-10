# OO reference pack

Olympic Oval, University of Calgary (opened 1987, speed-skating venue for the 1988 Winter
Olympics). Architect: Graham McCourt Architects (now GEC Architecture). Main contractor:
W.A. Stephenson Construction. The roof is precast concrete: 28 perimeter beams carry 84 more
beams that form the lattice of the vault (Wikipedia, citing the 1987 PCI Journal article by
Lester and Armitage). No exterior renovation found up to late 2026: the June 2026 Street View
spheres show the same walls, buttresses and annex as the older photos.

Marks: **[seen]** visible in a listed photo or Street View, **[lidar]** NRCan HRDEM 2020,
**[sat]** Esri World Imagery, **[plan]** UCalgary floor plans in `plans/`, **[inferred]** deduced.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4976471
(51.0771695, -114.1353252). z = 0 = grade at the annex entrance on the NE = LiDAR datum
1109.7 m asl. The grade on the N, SE, S, SW, W and NW sides is ~+1.3 m (berm) [lidar].

## Sources

Committable (free licence), in `../refs/` (see `../refs/SOURCES.md`):

| File | Date | Face / viewpoint | Features |
|---|---|---|---|
| ref1_vanvalkenburg.jpg | 2015 | SW long face, ~40 m | Precast base with vertical joints, 3-row glazing band, precast fascia, two leaning buttresses |
| ref2_thivierr.jpg | ~2007, winter | NW end arc, on the long axis, ~100 m | Whole end: centre buttress edge-on, others splayed, low vault above the fascia. Cmp: `../renders/cmp_ref2_thivierr.jpg` |
| ref3_shahroze.jpg | ~2010 | Long face, far | Vault silhouette and lattice |
| ref4_qyd_aerial.jpg | ~2006 | Aerial, oblique | Faceted vault, stadium plan |
| ref5_qyd_campus.jpg | ~2006 | Campus aerial | Context |

View only (`../refs/view_only/`, gitignored):

| File | Source | Features |
|---|---|---|
| sv_ne.png, sv_ne150.png, sv_ne255.png | Google Maps, UC Geospatial photo sphere N of the annex (21.8, 54.8), Jun 2026 | NE wall of the hall with blue-framed glazing band and buttresses; annex pavilions in beige precast with horizontal joints, dark ground-floor glazing, glazed gabled entrance on the NW face; railing along the raised deck. Cmps in `../renders/view_only/cmp_sv_ne*.jpg` |
| sv_p0/p30/p330/p60.png | Google Maps, UC Geospatial spheres Jun-Jul 2026, one 2019 interior | Mostly trees and the red sculpture; not used for geometry |
| sat_z18.jpg, sat_z19_annex.jpg | Esri World Imagery | Triangular lattice with dark joints, light grey vault, buttress shadows, annex cross of glazed galleries, roof hatches |
| lidar.npz/png, lidar_heights.txt | NRCan HRDEM 1 m (2020) | All heights below |

Faces: SW straight (ref1), NW arc (ref2), NE straight and annex (Street View 2026), roof
(sat, ref4). SE arc: no close photo, same as the NW arc [inferred].

## Massing (`build.py`)

| Part | Value | Mark |
|---|---|---|
| Footprint | stadium fitted to the oval part of OSM: straight 109.8 m, radius 45.6 m, axis bearing ~150 deg | [plan + OSM] |
| Eave (top of fascia) | 8.4 m | [lidar] |
| Crown (ridge along the straight) | 21.0 m (DSM 99th pct 21.1) | [lidar] |
| Vault profile | z = 21 - 12.6 (1 - w/R)^1.6, w = distance in from the wall | [lidar fit] |
| Lattice | 6 staggered rings of triangles with raised joints (md); no joints near the arc foci | [sat] |
| Wall | precast base 0-3.4, glazing band 3.4-6.3 (3 pane rows, mullions 1.6 m), fascia 6.3-8.4 standing 0.35 m proud | [seen ref1, sv] |
| Buttresses | 28: 5 per straight every 22 m (middle NE one inside the annex), 9 per arc every 20 deg; top 7.6 m at the wall, foot 6.5 m out | [seen ref1, ref2, sat]; count from PCI |
| Annex | OSM vertices 9-34, flat roof 6.8, parapet 7.3 | [lidar] |
| Annex galleries | glazed gabled cross, ridge 8.5 m, 5.2 m wide; NW and NE gable ends full-height glass | [sat, seen sv] |
| Annex storefront | ground-floor glazing 0-3 m on every long wall | [seen sv; other faces inferred] |
| Deck | paved deck 0.7 m over the bermed rooms NW of the annex, with railing | [lidar, plan B1]; height [inferred] |

## Plans (`plans/`)

From `data/OO.json` via `extract_plans.py OO`. B1 (ice level, 21 372 m2) vs OSM IoU 0.925;
the B1 outline runs ~15 m outside OSM on the SW straight (bermed rooms, not modelled). Floors
01/02 are mezzanines along the NE wall (IoU ~0.1, expected).

## Known gaps

- Real grade is bermed (+1.3 m) on most sides; the model ground is flat at z 0, so the base
  shows ~1.3 m more wall than in reality there.
- Buttress spacing on the arcs, the ring count of the lattice and the deck height are approximate.
- Annex SE and SW walls (towards the hall) have no photo; given the NE-face storefront pattern.

## Entrances (position [seen]: OSM entrance=yes nodes at both gallery gable ends, NW also in sv)

NW [seen sv 2026-06, view_only/sv_ent_nw*.png]: 6 leaves (3 pairs) in one row, light-silver frames, tall glass over a
dark lower panel, no transom, flush with the wall (0.3 m recess kept), no canopy, steps, ramp or opener post, flat
paved path to the sill (z 0). Solid beige fascia band above the doors to z 3.0 carrying lettering (not modelled);
the 4-tier glazed gable starts above it [seen]. Fixed dark glazing either side [seen] = the storefront of the
neighbouring walls. Width [inferred]: the OSM wall is 3.4 m, so leaves are 0.47 m (real group ~5 m, leaf ~0.85 m).
Gable glazing is 2 panes wide x 2 tall in the model, real is ~4 x 4 plus a triangular group [seen, not matched].
SE: pair of glass doors, silver frame, transom [inferred]: no photo (no Street View coverage).

| ent_ cam | OSM node (model x, y) | Model |
|---|---|---|
| ent_nw | (29.3, 34.9) | NW gallery gable end [seen sv] |
| ent_se | (45.2, 8.0) | SE gallery gable end [inferred look] |

Still [inferred]: SE doors, NE gable (no doors), SW wall, SE arc, small blue service doors at the base of the hall
NE wall and their position (seen in sv_hall_ne_a, not modelled: no OSM node, position unresolved), 3-rail deck
railing (model has a single rail), concrete deck base wall with recessed dark band.

The NE gable end (55.1, 32.8) has full-height glass but no OSM node: no doors modelled [inferred].
No other OSM entrance within 30 m of the footprint.
