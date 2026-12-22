# AU: Aurora Hall, reference pack

No floor plan exists in `data/` (so `extract_plans.py` has nothing to do; `refpack/plans/outlines.json` is written by hand
from OSM). Footprint: OSM way/392876765 (`refpack/osm.json`), tags `addr:city=Calgary`, `addr:housenumber=3272`,
`addr:postcode=T2N 5A5`, `addr:street=24 Avenue NW`, `building=residential`, `building:levels=9`, `height=26`,
`name=Aurora Hall`, `source=UofCRes`. Ring has 19 vertices; 13 are corners (build.py `CORNERS`), the other 6
(1, 11, 12, 16, 17, 18) are collinear. Area 1283 m2. Model: `build.py` on archkit (old modelkit script is in git history).

## Changes 2026-12-21 (facades as they stand in 2026)

- **South and north-west tips stand on columns** (were closed to the ground): soffit 2.75, silver band up to the first
  sills (4.02), red wall set back from the C/D corner to 6.5 m from the tip on A. [seen] sv_S, sv_S_h (Jul 2026),
  KA `refs/view_only/sv_exitE2.png` (Aug 2026). Camera positions refitted to the ring; from them the cut (6.3 and 7.3 m), the
  soffit (2.6 and 3.0) and the first three columns (2.9, 6.4, 9.5 m from the NW tip) [fit]. Fourth column and the
  same spacing at the south tip [inferred]. Louvre on the north-west back wall [seen sv_exitE2].
- **Tips**: red ledges are flush with the red wall and run round the point; between them the corner is cut back to a silver
  panel, and each ribbon on D ends in a blue-grey pane [seen sv_exitE, sv_exitE2 Aug 2026; vo_ucal_aurora_exterior].
- **Windows**: storeys staggered in pairs by 0.9 m, separate window and short ribbon on even storeys of D, long ribbon on odd
  ones, no ribbon in the silver top storey [seen vo_ucal_aurora_exterior; rhythm same in sv_S, sv_S_a, Jul 2026]. Narrow
  casement beside a wide pane with a pale blind [seen]; which blind is down [inferred].
- **Ground floor of A**: one ribbon of 4.4 m, then single windows on the grid above [seen sv_S, Jul 2026].
- **West stair bay**: glazing stops at the soffit; red wall below with a window and a pale door [seen sv_S_a, Jul 2026];
  door size [fit], its use unknown. 
- **North-east long face** [seen `refs/view_only/sv_NE.png`, `sv_NE_ground.png`, Aug 2026, found in this pass]: storeys as on the
  other long faces; ground floor is a storefront with silver piers from the entrance corner to the stair bay, a single glazed
  door standing back 1.4 m under the bay, then red wall. Piers and door placed by bearing from the pano [fit, about 0.5 m].
  Two concrete benches in front of that red wall [seen sv_NE_ground, Aug 2026].
- **Main entrance rebuilt**: long red wall and one door pair at the north end, in a pocket; it was a short red wall and 13 m of
  storefront with the doors at the south end. Details under Entrances [seen sv_E_door*, Jun-Aug 2026].
- **lo tier**: square posts under the three tips, so they do not float from afar.
- **Stair bays**: the glazing takes all of face C but its last 1.1 m (was 4.4 m of 7.5) [fit sv_NE, sv_S_a, 2026].
- **Colour**: silver panels are `cf_metal_white` with a warm grey tint (metal_silver rendered twice as dark as the sunlit photo);
  glass `cf_glass_clear`, pale grey-green.
- **Roof** [seen City aerial 16-18 Sep 2026, 0.094 m/px, view only]: smooth grey membrane; separate white and grey units and
  ducts instead of one screen; no roof over the stair bays, only the glass screen. Unit tops 28.4-31 are split between the
  units by guess from the lidar levels 29.5 and 31 [inferred].

## Frame and heights

- Origin: vertex mean of the OSM ring (`centroid_latlon` 51.074965, -114.134137). z = 0 is the floor of level 1 (the
  entrance pocket floor, 0.05 m at the doors). Viewer ground along the ring runs -0.46 to -0.03 m; walls go down to -0.76.
- [lidar] NRCan HRDEM 1 m surface minus terrain: flat roof 26.8, central roof structure about 29.5, highest unit about 31.
  (Read for the previous build; not re-run, numbers unchanged.)
- [seen] Level 2 at 3.2 and 8 upper storeys of 2.95 (9 levels, osm): fitted to the UCalgary exterior photo (view only).
  Parapet 0.4 [inferred]; stair glazing stands to 28.4 above the roof [seen]; soffit of the three covered tips 2.75 [fit 2026-12-21].

## What each part rests on

| Part | Status |
|---|---|
| Three-pointed pinwheel plan | [seen] OSM, Esri aerial, DSM |
| South-east side: red tip zone with ribbon windows on red ledges, grey panel face with punched windows, red ground floor, stair glazing with red lines, red tip face | [seen] vo_ucal_aurora_exterior, vo_ucal_aurora_2015 (aurora_hall_1) |
| East tip on columns over the entrance | [seen] same, and sv_E_door* (2026); six columns [fit] |
| West side | [seen] sv_S_a (Jul 2026), lower part behind trees; ground-floor windows [inferred] |
| North-east long face | [seen] sv_NE, sv_NE_ground (Aug 2026) |
| South and north-west tips on columns | [seen] sv_S, KA sv_exitE2 (2026) |
| Window positions (A `GRID` 13.4 + 2.7 i, 0.9 less on odd storeys; ribbons on A to 5.5 / 4.1, on D from 5.6 / 3.8 before the tip) | [fit] to the exterior photo; red (0.80, 0.04, 0.10) and pale silver (0.80, 0.785, 0.775) [seen], both tints of `cf_metal_white` |
| Roof plant | [seen] City aerial Sep 2026; heights [lidar], split between units [inferred] |

## Entrances

Street View (view-only) shows the east doors. OSM entrance nodes near the footprint (`osm_doors.py`, OSM API check): node 5740242630
`entrance=exit` at (-31.1, 15.9), 9.9 m off the west face of long face A (beyond the red tip), probably a misplaced
service/stair exit; not modelled. Node 1772231288 `entrance=yes` (-35.3, 41.2) is 22 m away, a neighbour. Other nodes
(279226357, 1772231314, ...) belong to buildings further north.

- East entrance (`ent_east`), refs `refs/view_only/sv_E_*.png` (Street View, pano 51.074978,-114.1337429, Jun-Aug 2026, view only):
  - [seen sv_E_door, sv_E_door2, sv_E_door_zoom, Jun-Aug 2026; same in vo_ucal_aurora_exterior] the entrance is a pocket. The stair glazing of
    face C ends in a red post; from there a plain red wall runs north-west (bench, black bin cabinet with a pale top). At its
    north end the door wall turns out to the north-east corner: narrow lights, one pale-framed door pair with a dark
    transom, silver corner post. The long storefront is round that corner, on the north-east face.
  - [fit] pano at (31.1, 5.3, 2.55), true heading = URL heading - 0.5, from the bearings of the north-east corner, stair bay and north-west
    tip (all within 0.5 degrees). Inner corner (14.7, 2.5), about +-1 m: from its bearing, the slope of the wall feet in the photo and
    the exterior photo. Red wall 10 m, door wall 5 m, doors 1.55-3.45 m from the inner corner, six round columns (r 0.3) by
    crossing bearings from both photos. Bench and cabinet by bearing.
  - Not modelled: floor mat, bollard, bike hoops, signs. Leaf width 0.95 [inferred].
  - Cameras `VIEWS["sv_ent_east"]` (80y 270h) and `VIEWS["sv_ent_door"]` (45y 262h). Before/after: `renders/cmp_ent_east_before_after.jpg`.
- [seen sv 2026-07] South faces (sv_S, sv_S_f, sv_S_h): no doors, red ground band with a long horizontal window strip (modelled on
  face A, u 11.1 to the stair glazing), red tip zone with ribbon windows on grey ledges, grey panel face with punched windows
  (about 1.2 m wide, 8 storeys, vertical rhythm), stair bay with red-framed glazing. Colours match the model tints. A sloped
  paved walk at the foot of the tip is [seen] but not modelled (ground is the viewer terrain).
- OSM exit node 5740242630 (off the west face): no photo.

## Camera and comparison

Fitted to the view-only exterior photo (a cropped banner, so the principal point was freed): rms about 6 px at 1500 px wide,
`loc [41.65, -35.46, 1.6]`, `euler [1.838, 0.015, 0.83]`, `lens 16.24` [fit]. Not in `CAMERAS` (no committable photo; no
free-licence photo of Aurora Hall was found). Committed before/after: `renders/cmp_ent_east_before_after.jpg` (first
2026-12-21 build | this one, camera `sv_ent_door`).

## Known gaps

West ground floor partly hidden by trees; no photo of the pocket floor level (the render ground at z = -0.02 hides
any steps). No floor plan.
