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
| ../refs/ref1_msc_summer.jpg | https://commons.wikimedia.org/wiki/File:Msc_summer.jpg | Bgwest | Public domain | SE entrance (assumed SE, see below); from the lawn, ~20 m | Glass drum (about 10 m tall, mullion grid), flat glass curtain wall either side, half-round concrete stair tower at right with a raked top, brown fascia behind |

View only (`../refs/view_only/`, gitignored; look and measure only):

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| vo_cana2.jpg | https://cana.ca/project-details/University-of-Calgary-MacEwan-Student-Centre (galleries/7-0004.jpg) | CANA | All rights reserved | **Aerial**, one long face (drum + two towers) and roofs, c. 1987 | Terraced massing: F1 glass behind round columns, F2 cream precast with a dark ribbon window, sloped glazing band on F3 and again at the base of F4, oval glass vault on the F4 roof, glass dome on a lower roof |
| vo_fl_49718638591.jpg | https://www.flickr.com/photos/pokoroto/49718638591 | Bracus Triticum | All rights reserved | SE face, frontal, from the S lawn in winter (rainbow steps visible) | Two half-round concrete towers with raked tops flanking the glass drum; cream band + ribbon window wing at left; sloped glazing and dark-brown fascia above |
| vo_fl_45744588634.jpg | https://www.flickr.com/photos/bencito_traveller/45744588634 | Bencito the Traveller | All rights reserved | Same long face, oblique, from the lawn | Storey count: ground windows, F2 ribbon, setback sloped glazing; stepped terraces at the ends |
| vo_fl_241195339.jpg | https://www.flickr.com/photos/chealion/241195339 | Chealion | CC BY-NC 2.0 | Corner of a wing, close | Cream precast bands, round column, round planter |
| vo_fl_1096683173.jpg | https://www.flickr.com/photos/m_d_v_c_a/1096683173 | MDV | CC BY-NC-ND 2.0 | View out of an upper-floor window | Not used for massing |
| vo_fl_2633347920.jpg | https://www.flickr.com/photos/digitalsadhu/2633347920 | digitalsadhu | CC BY-NC 2.0 | Path near the building | Not used for massing |
| vo_uc_hero.jpg | https://ucalgary.ca/facilities/buildings-grounds/buildings/macewan-student-centre | University of Calgary | All rights reserved | SE entrance from the paved plaza | Concrete tower at left of the glass drum, plaza paving |
| vo_uc_2.jpg, vo_cana.jpg | same pages | University of Calgary, CANA | All rights reserved | Interior atrium and skylight | Atrium under the oval vault |
| vo_esri_sat.jpg, vo_esri_east.jpg | Esri World Imagery export (server.arcgisonline.com) | Esri and partners | Terms of use, view only | **Roof**, 150 m and 48 m squares around the building | Cross-shaped F4 roof with dark sloped-glazing edge, oval vault (~40 x 10 m, centre (-4.7, -2.1)), glass dome (centre (28.5, 18.4), ~8.5 m) and pyramid skylight (~(18.7, 34)) on the F2 roof, open-air patio with tables and stairs in the E corner |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| SE (long, entrance) | 1 (ref1, side assumed) | 4 |
| NW (long, entrance) | 0 | 0 (aerial possibly) |
| SW | 0 | 0 |
| NE / MacEwan Hall junction | 0 | 0 |
| Roof | 0 | 3 (aerial, 2 satellite) |

Which long face ref1 shows is not certain: the SE face is the plaza/lawn side and fits the tower
position (tower NE of the drum, at right). The NW face has the same tower-drum-tower layout.

Searched: Commons (search, Category:University of Calgary, Category:Buildings of the University
of Calgary, Category:MacEwan Conference & Event Centre), Flickr (tag feeds, text and geo search
with and without free-licence filter, licences read via oEmbed), Openverse (blocked by Cloudflare,
HTTP 429), UCalgary facilities, Students' Union and CANA pages, web search. Only one free-licence
exterior photo exists that we could find.

## Plans (`plans/`)

Source: `data/MSC.json` (UCalgary ArcGIS wayfinding PDF, 2020), via
`python3 -I models/_tools/extract_plans.py MSC`. Plan footprint vs OSM IoU 0.904 on every floor,
F01 centroid offset (-2.29, 0.14) m. The offset comes from the E corner (patio and stairs to
MacEwan Hall), which OSM includes and the plan does not; the W, SW and NW edges line up within
about 1 m, so no plan correction was applied.

| Level | Area m² | Outline vs OSM IoU | Used for | z (m) |
|---|---|---|---|---|
| B1 | 5875 | 0.72 | not modelled (below grade) | -4.5 to 0 |
| 01 | 5797 | 0.84 | not used; OSM ring used instead | 0.0 to 4.5 [inferred] |
| 02 | 5482 | 0.83 | F2 ring (simplified) | 4.5 to 8.7 [inferred] |
| 03 | 3547 | 0.54 (terraced, expected) | F3 ring (simplified, SW notch kept) | 8.7 to 12.9 [inferred] |
| 04 | 2496 | 0.39 (terraced, expected) | F4 ring (cross shape, simplified) | 12.9 to 17.1 [inferred] |

## Massing and materials

- Footprint F1: OSM ring, simplified (stair bumps removed, towers built separately) [plan/OSM].
- Storey count 4 above ground [seen: vo_cana2, vo_fl_45744588634, ref1]. Storey heights 4.5 / 4.2 /
  4.2 / 4.2 m [inferred] from photo proportions (drum diameter 7.4 m used as the scale).
- F1: dark glazing behind columns, cream band at the top [seen: vo_cana2]. Modelled with
  `curtain_grey` + `cream_precast` all round [inferred on SW, NE].
- F2: cream precast with a continuous dark ribbon window [seen: SE in vo_fl_49718638591, aerial].
  `ribbon_window` all round [inferred on SW, NW, NE].
- Entrance bays between the towers: glass curtain wall over F1-F2 [seen: ref1 on SE]; NW bay
  mirrored [inferred].
- F3 and F4: cream upstand, sloped glazing leaning in ~1.3 m, dark-brown fascia [seen: aerial,
  SE photos]; same detail on every face [inferred].
- Stair towers: four half-round concrete towers, ~4.4 m wide, 5-6 m proud of the long walls, top
  13.5 m [plan position; height inferred from vo_fl_49718638591]; the raked tops are modelled flat.
  F4 arms that reach the towers in the plan are not modelled.
- Glass drums: SE centre (9.8, -35.2) r 3.7, NW centre (-27.4, 28.9) r 3.8, top 10.2 m [plan/OSM
  position; height seen in ref1].
- Roof: oval vault skylight on F4, glass dome and pyramid skylight on the F2 roof [seen:
  satellite]; heights of the skylights [inferred].
- E corner (patio, stairs to MacEwan Hall, area in OSM only): one storey with a flat roof
  [inferred]; it is really an open-air patio over a lower level with stairs.
- NE junction with MacEwan Hall follows OSM [inferred, not seen].
