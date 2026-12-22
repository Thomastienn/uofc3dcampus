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
| ref1_vanvalkenburg.jpg | 2015 | SW long face, ~40 m | Precast base with vertical joints, 4-row glazing band, precast fascia, two leaning buttresses |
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

## Massing (`build.py`), remodelled 2026-12-21

"aerial" = City of Calgary orthophoto, Sep 2026, 0.094 m/px (local copy, not committed). "sv" = Street View, Jun 2026.

| Part | Value | Mark |
|---|---|---|
| Footprint | stadium fitted to the oval part of OSM: straight 109.8 m, radius 45.6 m, axis bearing ~149 deg; drawn as 28 straight sides | [plan + OSM; sides: aerial] |
| Roof lattice | 124 flat triangles, sides ~18-25 m: rim corners, peaks at mid bay (22 m off the axis), low points between them, ridge on the axis | [seen aerial, sv_hall_ne_a] |
| Roof heights | rim 9.0, peaks 18.3, low points 17.5, ridge 21.2, falling to 14.6 at the ends | [lidar, least-squares fit, residual 0.20 m] |
| Roof surface | silver-grey metal tiles, dark joints ~0.3 m on every fold | [seen aerial, sv_hall_ne_a] |
| Wall | base panels 0-3.4 with a sill ledge, clerestory 3.4-6.4 (4 pane rows x 8 lights per bay), cream fascia to 7.8, sloped grey metal gutter band to 9.0 | [seen ref1 2015, unchanged in sv] |
| Sloped glazing | two bays each side of the annex: glass from 6.4 at the wall to 2.9 at 4.3 m out, light bottom panels, glass and navy panels below, one white door | NW side [seen sv_hall_ne_a/b]; SE side [seen aerial, lidar; ground storey inferred] |
| Blue doors | two at the base of the third bay NW of the annex | [seen sv_hall_ne_a] |
| Buttresses | 28: every 18.3 m on the straights, every 22.5 deg on the arcs (the one inside the annex link is left out); 7.7 m at the wall, foot 10.4 m out, 1.2 m wide | [seen aerial, ref1; reach: lidar] |
| Annex pavilions | four precast boxes z 2.55-7.3 that overhang the ground storey by 1.6 m, 3 rows of panels, sloped metal coping; roof 7.1 | NW faces [seen sv_ent_nw_close]; plan and roofs [seen aerial, lidar]; other faces [inferred, same pattern] |
| NW entrance bay | glass between the pavilions, 4 rows x 2 lights, z 2.7-7.0, glass gable to 8.5 with a metal hood; light lintel; 6 leaves (3 pairs) with side lights, 8.4 m in all | [seen sv_ent_nw_close] |
| SE entrance bay | as the NW one, with one pair of doors | [inferred] |
| Glazed cross and hall link | gabled skylights 3.3 m wide (7.7 m over the link), ridge 8.45, white pane grid; the link splays out to meet the sloped glazing | [seen aerial; heights lidar] |
| Decks | both sides of the link, z 0.3 (real 0.1, raised so that the terrain stays below); banded paving and 3-rail railing on the NW one | [seen aerial, sv_hall_ne_a; lidar] |

## Plans (`plans/`)

From `data/OO.json` via `extract_plans.py OO`. B1 (ice level, 21 372 m2) vs OSM IoU 0.925;
the B1 outline runs ~15 m outside OSM on the SW straight (bermed rooms, not modelled). Floors
01/02 are mezzanines along the NE wall (IoU ~0.1, expected).

## Known gaps

- Real grade is bermed (~+1 m) on most sides; the model ground is flat at z 0, so the base
  shows ~1 m more wall than in reality there.
- The real hall stands ~1 m further NE and is turned 0.7 deg from the OSM outline [lidar, aerial]. The model keeps
  the OSM placement, because the floor plans and paths use it.
- No photo from 2020 or later at eye level: annex SE, SW and NE faces, SE entrance, SW side and both ends of the hall.
- NW door lintel carries "Olympic Oval" and "Anneau olympique" in dark letters [seen Street View, Jun 2026]: drawn.
  No Olympic rings or emblem in any eye-level picture of the annex.
- The deck has a planted ditch with a dark window band under its NW edge [seen sv_hall_ne_a]; the flat ground hides it.

## Entrances (position [seen]: OSM entrance=yes nodes at both ends of the glazed cross, NW also in sv)

NW [seen sv 2026-06, view_only/sv_ent_nw*.png]: 6 leaves (3 pairs) in one row, light-silver frames, tall glass over a
lower panel, no transom, side lights both ends, under the overhang, no canopy, steps, ramp or opener post, flat paved
path to the sill (z 0). SE: the same storefront with one pair of doors [inferred]: no photo.

| ent_ cam | OSM node (model x, y) | Model |
|---|---|---|
| ent_nw | (29.3, 34.9) | doors 1.6 m behind the node, under the overhang [seen sv] |
| ent_se | (45.2, 8.0) | doors 1.6 m behind the node [inferred look] |

The NE end (link to KNB) has no OSM node: no doors modelled [inferred]. The white door in the sloped glazing and the
two blue doors NW of the annex are drawn but are not OSM entrances.

Street View tries on 2026-12-21, both without coverage: 51.076364,-114.136540 (SW side), 51.077180,-114.134600 (SE of the annex).
