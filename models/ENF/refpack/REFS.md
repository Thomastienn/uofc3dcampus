# ENF reference pack

Engineering Block F, Schulich School of Engineering, University of Calgary. Completed 1982, the
last block of the original complex (civil engineering wing). No front entry: the main access is
the link through Engineering Block E (ENE), whose taller south block stands against ENF's north
edge (x -5.6..21.5). The south face looks over a lawn with spruces to the campus road; the east
face looks onto the plaza in front of Block G.

Marks: **[seen]** in a listed photo, **[plan]** from refpack/plans, **[inferred]** deduced, not
seen. Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493220
(51.079437, -114.1325947). z 0 = floor 01 = grade at the S face (same datum as ENA-ENE).

## Photos

| File | Licence | Viewpoint | Shows |
|---|---|---|---|
| ref1_kv_se.jpg | CC BY-SA 4.0 (KartaView) | road SE, ~60 m, Apr 2018 | S face (E two-thirds), SE corner, E face with the round logo and the NE bump, P1 east box above the parapet |
| ref2_kv_se.jpg | CC BY-SA 4.0 (KartaView) | road SE, ~45-75 m, Nov 2017 | S face W half, SW corner, P1 west strip and east box steps |
| ref3_kv_s.jpg | CC BY-SA 4.0 (KartaView) | road S of the plaza, ~55 m, Mar 2018 | E face and its bump, SE corner, P1 box above the S face |
| view_only/vo_esri_top.jpg | Esri terms (view only) | aerial, roofs lean ~4.2 m E and ~1 m S at the main roof | footprint, P1 boxes, rooftop fans, W stair box |

Coverage: S face [seen], E face [seen], roof [seen] (aerial). W face and the exposed parts of
the N face (x -25.1..-5.6 and 21.5..29.3): no photo.

## Plans

`python3 -I models/_tools/extract_plans.py ENF`: floors 02, 03, B1, B2 all match OSM (outline IoU
0.92-0.96, footprint/OSM IoU 0.96, centroid offset -0.63, 0 m). No offset applied. Floor 01 covers
only the N half (area 671 m2): its S half is open to B1 (double-height lab) [plan], which is why
the ground storey of the S face is blank [seen]. P1 is a partial penthouse [plan]: an east box
x -1.8..17.1, y -6.9..9.55 and a west strip x -21.1..-1.8, y -6.8..0.8 that runs W to the stair
tower (plan x -27.6..-20.5, clipped to the footprint's W bump at x -26.7).

## Heights (photo fit)

One joint least-squares fit over the three KartaView frames (work/fit.py, not committed):
per photo yaw, pitch and focal length, GPS position free within ~3 m, shared heights, 13 image
points (roof corners at both ends, penthouse corners, SW base), rms 5.5 px. Relative heights are
stable to ~0.3 m across priors (camera height, fixed or free positions); the absolute datum
assumes grade at the S face = F01.

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM ring; N edge between the nodes shared with ENE pulled 5 cm S | [plan] [seen] aerial |
| Main block | 3 storeys; parapet top 14.0 (fit 14.0-14.3 above grade), roof 13.4 | [seen] |
| Storeys | F02 4.6, F03 9.2: window sills at ~5.8 and ~10.7 in ref2 | [seen] |
| P1 east box | top 19.4 (fit 5.4 m above the parapet) | [seen] ref1-3; outline [plan] |
| P1 west strip + W stair | top 17.9 (fit 3.9 m above the parapet) | [seen] ref2 step; outline [plan] |
| E bump (x 29.3-30.8) | same height as the main roof | [seen] ref1, ref3 |
| Rooftop fans | one 9 x 5 x 1 m louvre box on the east box | [seen] aerial; size [inferred] |
| Grade | S lawn at F01, falling ~2 m to the road (camera fit z -0.9 for a ~1.4 m dashcam) | [seen] |
| Basements B1, B2 | not exposed | [seen] S, E; W [inferred] |
| Esri lean | main roof leans ~4.2 m E for 14 m (~0.30 m per m, less than the 0.37 campus figure) | [seen] |

## Materials

| Face | Tile | Mark |
|---|---|---|
| S face | blank ground storey (cream_precast), two rows of precast_punched_25 (real: two narrow windows per 3 m bay), cream band above; projecting piers 0.45 x 0.35 m every ~3 m, full height (cream swatch) | [seen] |
| N face, exposed parts | same as S | [inferred] (plans show the same piers) |
| N face against ENE | no facade (hidden by ENE's taller south block) | [plan] |
| E face and bump | cream_precast with the school name in plain lettering (real: round Schulich logo, not drawn) | [seen] |
| W face, W stair bump | cream_precast, blank | [inferred] |
| P1 boxes | cream_precast, blank | [seen] S and E sides; N, W [inferred] |
| Colour | grey-beige tint (0.84, 0.83, 0.80): ref1 sunlit wall ratio 1 : 0.965 : 0.86 | [seen] |
| Roofs | roof_membrane, grey_mid cap, concrete parapet inner face | [seen] aerial |

## Cameras

- ref1_kv_se, ref2_kv_se, ref3_kv_s: from the joint fit (loc, target, lens in build.py). The fitted
  cameras sit at z -0.9, under the z 0 render ground, so they are lifted 1.0 m for the renders:
  the building shows ~1 m low in renders/cmp_*.jpg. Massing, roof steps and the E face extent
  match within ~10 px.
- vo_top: loc (8, -1, 1000), 473.7 mm, 760 x 380, against vo_esri_top.jpg cropped to native px
  (400..1160, 420..800). Footprint, P1 boxes and fans match once the ~4-5 m E lean is allowed for
  (cmp in renders/view_only/).
