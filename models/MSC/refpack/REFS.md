# MSC reference pack

MacEwan Student Centre, University of Calgary (building 39, 402 Collegiate Blvd NW). Completed
1987; architect Maurice Sunderland Architecture, contractor CANA (cana.ca project page). Home of
the Students' Union. MacEwan Hall (code MH, the 1967 ballroom with the dark metal roof) adjoins it
on the NE and is a separate model.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973040
(51.0782119, -114.1317099). The building grid is rotated: long walls run along
e = (0.876, 0.482) (NE), the SE face normal is (0.482, -0.876).

## Photos

Committable (free licence, in `../refs/`):

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ../refs/ref1_msc_summer.jpg | https://commons.wikimedia.org/wiki/File:Msc_summer.jpg | Bgwest | Public domain | SE entrance from the lawn, ~20 m (SE confirmed: same tower-drum layout and banner tower as the hhs photos; the satellite shows the rainbow steps at this face) | Glass drum with mullion grid, glass curtain wall in the bay, half-round concrete tower at right |

View only (`../refs/view_only/`, gitignored; URLs in `../refs/SOURCES.md`): five Flickr photos of
the SE face (hhs 6040430028 frontal, hhs 6039880827 close oblique, m_d_v_c_a 5461381121 winter,
pokoroto 49718638591 winter frontal, bencito_traveller 45744588634 oblique), the CANA aerial
(7-0004, from the E, c. 1987), the UCalgary hero (SE plaza), an Esri World Imagery roof view and
the City of Calgary 3D Buildings record (heights).

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| SE (long, entrance) | 1 | 6 (5 ground photos, 1 aerial) |
| E corner (patio, stairs) | 0 | 1 (aerial) + satellite |
| NW (long, entrance) | 0 | 0 (satellite only: tower and drum tops) |
| SW | 0 | 0 |
| NE / MacEwan Hall junction | 0 | 0 (satellite only) |
| Roof | 0 | aerial + satellite |

No exterior photo of the NW, SW or NE faces was found (Commons, KartaView, Flickr search pages,
UCalgary, SU, CANA, MacEwan Centre; UCalgary Digital Collections is blocked by a bot check).

Comparisons (view only, `../renders/view_only/`): `cmp_vo_fl_6040430028.jpg` (hand camera, SE
frontal), `cmp_vo_cana_7-0004.jpg` (hand camera, aerial), `sat_overlay.jpg` (rings on the
satellite). Committed: `../renders/cmp_ref1_msc_summer.jpg`.

## Plans (`plans/`)

Source: `data/MSC.json` (UCalgary ArcGIS wayfinding PDF, 2020), via
`python3 -I models/_tools/extract_plans.py MSC`. Plan footprint vs OSM IoU 0.904 on every floor,
F01 centroid offset (-2.29, 0.14) m. The offset comes from the E corner (patio and stairs to
MacEwan Hall), which OSM includes and the plan does not; the W, SW and NW edges line up within
about 1 m, so no plan correction was applied.

| Level | Area m² | Outline vs OSM IoU | Used for | z (m) |
|---|---|---|---|---|
| B1 | 5875 | 0.72 | not modelled (below grade) | -4.5 to 0 |
| 01 | 5797 | 0.84 | not used; OSM ring used instead | 0.0 to 4.5 [seen] |
| 02 | 5482 | 0.83 | not used; OSM ring minus the E-corner patio | 4.5 to 8.9 [seen] |
| 03 | 3547 | 0.54 (terraced, expected) | F3 ring (simplified, SW notch kept) | 8.9 to 13.3 [seen] |
| 04 | 2496 | 0.39 (terraced, expected) | F4 ring (cross shape, simplified) | 13.3 to 17.7 [city data] |

## Massing and materials

Heights (z = 0 is the F1 floor at the SE entrance, grade 1111.94 m):

| Item | Before | Now | Source |
|---|---|---|---|
| F4 roof | 17.1 | 17.7 | City 3D Buildings rooftop 1129.63 - 1111.94 [city data] |
| F3 fascia top | 12.9 | 13.3 | SE wing bands in vo_fl_6040430028 (~13.7 m from the tower scale) [seen] |
| F2 / F3 floor | 4.5 / 8.7 | 4.5 / 8.9 | SE wing bands [seen] |
| Stair tower top | 13.5 | 12.3 | tower height/width 2.5-2.6 in vo_fl_6040430028, tower top just below the F3 fascia in the aerial [seen] |
| Stair tower width | 4.4 | 5.0 | tower width / tower spacing 0.25 in vo_fl_6040430028 [seen] |
| Glass drum top (with cap) | 10.7 | 9.7 | drum top at 0.79 of the tower height [seen] |
| SE drum radius | 3.7 | 3.9 | drum width / tower spacing 0.38 [seen] |

- Footprint F1: OSM ring, simplified (stair bumps removed, towers built separately) [plan/OSM].
  All walls are pulled in 5 cm so none is coplanar with MacEwan Hall on the NE side.
- Storey count 4 above ground [seen: SE photos, aerial].
- F1: dark glazing recessed 1.5 m behind the column line under a deep beige band, 3.2-4.5 m
  [seen on SE and the E wing in the aerial]; the same on SW, NW, NE [inferred]. Round columns
  are not modelled.
- F2: flush with the F1 band (not set back as in the first pass): beige band 4.5-5.2, continuous
  blue ribbon window 5.2-7.6, beige band 7.6-8.9 [seen SE]; all round [inferred on SW, NW, NE].
  It uses the OSM ring minus the E-corner patio. The first-pass F2 ring poked about 2.4 m into
  MacEwan Hall at (28, 32); fixed.
- Entrance bays between the towers: glass curtain wall from the ground to the F3 fascia, standing
  forward of the F3 terrace [seen SE: photos and aerial]; NW bay mirrored [inferred].
- F3 and F4: beige upstand, blue sloped glazing leaning in ~1.3 m, dark-brown fascia [seen SE and
  aerial]; the same detail on every face [inferred on SW, NW, NE].
- F4 extent: plan outline; the aerial agrees that F4 rises just behind the F3 fascia on the SE
  side [seen, approximate]. F4 arms that reach the towers in the plan are not modelled.
- Stair towers: four half-round light-grey concrete towers [seen SE; NW positions from the plan
  and satellite]. The real tops are raked (rising towards the building); modelled flat.
- Glass drums: SE centre (9.8, -35.2) r 3.9 [seen], NW centre (-27.4, 28.9) r 3.8 [plan; height
  inferred, same as SE].
- Roof: oval vault skylight on F4, glass dome and pyramid skylight on the F2 roof [seen:
  satellite, aerial]; skylight heights [inferred].
- E corner: patio deck on the F1 roof (4.5 m) with stairs down to MacEwan Hall [seen: aerial,
  satellite, c_UCalgaryTFDL taken from the deck]; modelled as a flat F1 roof without railings.
- Ground: falls 2.7 m from the SE entrance to the E corner [city data]; the model keeps a flat
  base at z = 0, so the exposed lower level at the E corner is not modelled.
- NE junction with MacEwan Hall follows OSM [inferred, not seen].
