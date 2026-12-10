# AU: Aurora Hall, reference pack

No floor plan exists in `data/` (so `extract_plans.py` has nothing to do; `refpack/plans/outlines.json` is written by hand
from OSM). Footprint: OSM way/392876765 (`refpack/osm.json`), tags `addr:city=Calgary`, `addr:housenumber=3272`,
`addr:postcode=T2N 5A5`, `addr:street=24 Avenue NW`, `building=residential`, `building:levels=9`, `height=26`,
`name=Aurora Hall`, `source=UofCRes`. Ring has 19 vertices; 13 are corners (build.py `CORNERS`), the other 6
(1, 11, 12, 16, 17, 18) are collinear. Area 1283 m2. Model: `build.py` on archkit (old modelkit script is in git history).

## Frame and heights

- Origin: vertex mean of the OSM ring (`centroid_latlon` 51.074965, -114.134137). z = 0 is the floor of level 1 (the
  entrance pocket floor, 0.05 m at the doors). Viewer ground along the ring runs -0.46 to -0.03 m; walls go down to -0.76.
- [lidar] NRCan HRDEM 1 m surface minus terrain: flat roof 26.8, central roof structure about 29.5, highest unit about 31.
  (Read for the previous build; not re-run, numbers unchanged.)
- [seen] Level 2 at 3.2 and 8 upper storeys of 2.95 (9 levels, osm): fitted to the UCalgary exterior photo (view only).
  Parapet 0.4 [inferred]; stair glazing stands to 28.4 above the roof [seen]; soffit of the covered east tip 3.0 [seen].

## What each part rests on

| Part | Status |
|---|---|
| Three-pointed pinwheel plan | [seen] OSM, Esri aerial, DSM |
| South-east side: red tip zone with ribbon windows on red ledges, grey panel face with punched windows, red ground floor, stair glazing with red lines, red tip face | [seen] vo_ucal_aurora_exterior, vo_ucal_aurora_2015 (aurora_hall_1) |
| East tip on columns over the entrance | [seen] same; column count and positions [inferred] |
| West and north sides | **[inferred]**: rotated copies of the south-east side (the footprint repeats three times). The aerial only shows red at the west tips |
| Other two tips closed down to the ground | [inferred] |
| Window positions (A face centres 11.3 ... 34.2, red-zone ribbon 1.1-5.0, tip ribbon 9.6-end) | [fit] to the exterior photo; red (0.70, 0.05, 0.09) and pale grey [seen], made by tinting `cf_metal_white` and `cf_metal_silver` |
| Roof structure outline and heights | [seen] DSM, Esri; units simplified |

## Entrances

Street View (view-only) shows the east doors. OSM entrance nodes near the footprint (`osm_doors.py`, OSM API check): node 5740242630
`entrance=exit` at (-31.1, 15.9), 9.9 m off the west face of long face A (beyond the red tip), probably a misplaced
service/stair exit; not modelled. Node 1772231288 `entrance=yes` (-35.3, 41.2) is 22 m away, a neighbour. Other nodes
(279226357, 1772231314, ...) belong to buildings further north.

- East entrance (`ent_east`), refs `refs/view_only/sv_E_*.png` (Street View, pano 51.074978,-114.1337429, Jun-Aug 2026, view only):
  - [seen sv 2026-08] one glass double-door pair (2 leaves), pale silver frame, transom band, storefront glazing with narrow
    mullions running north to the corner, doors about 1 m behind the column line (`recess=1.0`), no opener post.
  - [seen sv 2026-08] round, thick pale-concrete columns (r 0.3 modelled), flat pale grey panel soffit (`GREY`), red wall south of the
    doors with a bench and 2 dark bins at its foot (md boxes).
  - [inferred] door centre u 6.0 (photo: doors nearer the north half than the red wall, no scale), hole u 4.2-17.5,
    column count and positions (photo: 3 big + 2 further; positions guessed), door leaf width 0.95, bench/bin sizes; floor
    mat, bollard and bike hoops not modelled; a second door pair is not visible (a column may hide it; none modelled).
  - Camera `VIEWS["sv_ent_east"]` (view-only render, `renders/view_only/`): URL heading 270h is unreliable, rendered at 252 from
    (30, 3.8); `renders/view_only/cmp_sv_ent_east.jpg` compares it. Committed before/after: `renders/cmp_ent_east_before_after.jpg`.
- [seen sv 2026-07] South faces (sv_S, sv_S_f, sv_S_h): no doors, red ground band with a long horizontal window strip (modelled on
  face A, u 11.1 to the stair glazing), red tip zone with ribbon windows on grey ledges, grey panel face with punched windows
  (about 1.2 m wide, 8 storeys, vertical rhythm), stair bay with red-framed glazing. Colours match the model tints. A sloped
  paved walk at the foot of the tip is [seen] but not modelled (ground is the viewer terrain).
- [inferred] West and north sides, OSM exit node 5740242630: no photo (Street View black at about 10 probe points).

## Camera and comparison

Fitted to the view-only exterior photo (a cropped banner, so the principal point was freed): rms about 6 px at 1500 px wide,
`loc [41.65, -35.46, 1.6]`, `euler [1.838, 0.015, 0.83]`, `lens 16.24` [fit]. Not in `CAMERAS` (no committable photo; no
free-licence photo of Aurora Hall was found). Committed before/after: `renders/cmp_ent_east_before_after.jpg` (old modelkit
model | archkit model, same camera).

## Known gaps

No ground-level photo of the west and north tips, or the pocket floor level (the render ground at z = -0.02 hides
any steps). No floor plan.
