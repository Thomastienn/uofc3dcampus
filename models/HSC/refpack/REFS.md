# HSC reference pack

Health Sciences Centre, University of Calgary Foothills campus, 3330 Hospital Drive NW.
Completed 1972 (opened as the Health Sciences Building, campus start 1975). Architect:
Culham Pedersen Valentine. Contractor: CANA (Calgary's first construction-management
contract). About 600 000 ft2 (55 700 m2), described as "four-storey" with **interstitial
construction** (service floors between the lab floors), precast and cast-in-place concrete
plus structural steel (CANA project page, text only).

Marks: **[seen]** = visible in a listed photo or the aerial. **[plan]** = read from `plans/`.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/487856206
(51.0659451, -114.133977).

## Remodel on archkit (current build.py)

Heights now from **[lidar]** NRCan HRDEM 1 m (2020), `refs/view_only/lidar_heights.txt`, datum 1093.53 m asl
(10th pct of the ground outside the walls); model z = 0 is datum + 0.4 m (E-side ground / main entrance).
Ground by side above datum: N +0.2, NE +0.2, E +0.4, SE +3.9, S +2.6, SW +0.4, W +0.8, NW +0.8
(the S and SE grade is higher than z = 0; walls there stop at the z = -0.02 ground plane [lidar]).
Roof levels: 16.3 m (7004 m2), 21.9 m (362 m2), 24.7 m (226 m2); max 26.0 m (99th pct 24.8); footprint 14289 m2.
**The old 18.5 m body and 29.5 m grey top were photo guesses and contradict LiDAR**: the whole footprint tops
out at 16.3 m apart from the NE block. So: roof z 15.9 [lidar]; beige body to 11.5 [seen, proportions in hero and
KartaView: the beige is ~60 % of the height up to the light band]; light-grey metal band 11.5-13.1 and dark grey
metal 13.1-15.9, inset 2 m [seen hero/KartaView shape, split heights inferred]; pier tops 19.1 [lidar, 19.3-19.5 above
datum at vertices 12 and 13]; NE yard block 21.5 and white fan penthouse 24.3 [lidar 21.9 / 24.7; box sizes and
centres (47,49, 22x16.5) and (43,36.5, 20x12) inferred from the LiDAR cells, angle -26 deg from the old build].
Rib screen on edges 10-12 up to 21.5 [seen hero, aerial].

Facade update [seen sv 2026-07 sv_E, sv_E_wide, sv_face9, sv_E1, sv_svc]: walls are sand/tan textured panels (tint 0.80, 0.73, 0.62), not grey beige; windows narrow tall dark glass (1.0 m wide, pitch 1.8 m, rows z 0.9-3.1 and 4.7-6.9 [seen rhythm, heights inferred]); no louvre band on edges 9-10 where photos show none. Edge 9 [seen sv_E_wide, sv_face9]: ground floor to 4.2 m plain tan with small windows, upper storeys to 11.5 clad in blue / pale green / grey 3.2 m panel strips cantilevered 1.8 m on round columns (column pitch and panel widths inferred), windows in 2 rows of dark glass. Edge 1 S part [seen sv_svc, small]: pale cream-grey panels with wide ribbon windows. Edge 1 N end [seen sv_E1]: glass curtain wall. Edges 11, 12, 13+ coloured panels: NOT modelled, [inferred] (no photo of those faces except sv_E9 showing the same panels at the N end).

Earlier facade (KartaView, kept for the other faces): two window rows, dark louvre band z 7.6-10.6 [seen, heights inferred], blank precast above.
dark louvre band z 7.6-10.6 with slats [seen, heights inferred], blank precast above. Edge 12 [seen hero]: dark glazed
curtain bays between three 5 m piers standing 2.5 m proud (u 6, 15, 24); real bays are deeper recesses.
Piers (vertices 0, 8, 11, 12, 13, 15, 20; 11 and 12/13 [seen], rest [inferred, plan stair cores]), the atrium strip
(10 m glazed, edges 13-14 [aerial], slope inferred), the silver duct (1.6 m) and the P1 ring (OSM inset 2 m minus
atrium strip and NE block, simplified) are carried over from the old build.

### Entrances (OSM node ids unavailable: Overpass blocked; positions from osm_paths.json via osm_doors.py; looks [inferred])

| Key | Edge, u | OSM entrance node (model frame) | Notes |
|---|---|---|---|
| E (main) | 10, 1.4-5.7 | (63.9, 41.3) `entrance=yes` and (60.8, 34.9) `entrance=yes`, snapped to the ends of the 7.1 m jog (vertices 11 and 10) | plain 1.0 m deep recess, no canopy, no columns, level threshold, silver frame, dark glass [seen sv 2026-07 sv_E]; leaf count 2 [inferred, dark interior] |
| E9 | 9, 53-57 | same node (60.8, 34.9) | door not visible in sv_E9 / sv_face9 (behind columns); kept as OSM node, 2 leaves under the edge-9 overhang [inferred] |
| E1 | 1, 51.6-56 | (21.5, -19.3) `door=hinged, entrance=yes`, 1.5 m off the wall | 2 silver glass leaves, sidelites, transom, white fascia canopy 1 m out, 2 white round columns, door-opener post, ramp with rail [seen sv 2026-07 sv_E1]; ramp side [inferred]; glass curtain wall left of it (u 38-51.6, z 0-9) [seen sv 2026-07 sv_E1, top inferred] |
| bridge | 12, 20.3-23.7, floor z 4.4 | (31.8, 80.8) and (31.6, 80.9) `entrance=yes, level=1`, 7.2 m off the end of edge 12 | skywalk to HMRB / Parking Lot 6 [seen hero, aerial]; door moved into the bay between the NNE piers (the vertex-13 pier covers the node's u) with a 7 m glazed tube; floor height [inferred] ; no Street View imagery: all [inferred] |
| svc | 1, 12.6-16.6 | (8.6, -61.4) `entrance=service, level=2`, 8.3 m off edge 1 | small glazed door with blue sign [seen sv 2026-07 sv_svc, low resolution]; solid leaves dropped; node level 2 and S grade +2.6/+3.9 m [lidar]: floor placed at z 0 [inferred] |

Not modelled: other skywalks and pedways (Lot 6, Lot 8, hospital), signs, pyramid skylights, roof steps, the sloped
light band at the dark level's base (drawn vertical). No entrance photo was found.

## Photos

Committable: **none found.** View only (gitignored, `../refs/view_only/`):

| File | Source | Licence | Face / viewpoint | Features |
|---|---|---|---|---|
| vo_uc_hero.jpg | UCalgary facilities HSC page (hero) | All rights reserved | **NE corner** from the road south of Parking Lot 6, ~40 m, wide lens. Left: E face N part (edges 9-11). Right: NNE face (edge 12) | NE corner pier with the UCalgary sign, edge-12 recessed bays, tower at vertex 13 (HMRB junction), skywalk to Lot 6 beyond, rib screen above edge 12, grey top level |
| kv_34613666.jpg | KartaView photo 34613666 (2017-05) | KartaView imagery (CC BY-SA 4.0 per KartaView terms; uploader not given, so kept view-only) | **E face N part** from the east road, ~50 m | Window rows, dark louvre band, wide pier at the vertex-11 jog, sign pier, grey top level set back, light band at its base |
| esri_top.jpg | Esri World Imagery export (bbox around HSC, 1024 px, ~0.29 m/px) | Esri terms, view only | **Roof**, vertical | Roof levels, atrium glazing, NE mechanical yard, ducts, adjacent buildings |

Orientation check: the hero shows a "Parking Lot 6" sign under the skywalk. OSM puts Lot 6
(way/176381376) north-east of HSC and the skywalk (way/488003390) from the HMRB/HSC corner at
(32, 81) to Lot 6. So the hero is the **NE corner seen from the east**, not the SE corner as
the first pass assumed. The aerial confirms it: the S face (edge 20) stands about 15-20 m from
the hospital buildings, so it cannot be seen as open as in the hero. KartaView GPS and
heading are only approximate (about 30 m off).

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py HSC`. Levels B1, G1, 01, 02, P1, all polygons.

| Level | Area m2 | IoU outline/OSM | Notes |
|---|---|---|---|
| B1 | 15074 | 0.870 | basement, not modelled |
| G1 | 14571 | 0.879 | full footprint; plan footprint/OSM IoU 0.917, centroid offset (-1.8, 1.9) m |
| 01 | 13434 | 0.882 | full footprint, interior holes (double-height rooms) |
| 02 | 12989 | 0.852 | as 01, holes near (-39, 3) and (-58, 11) |
| P1 | 14257 | 0.926 | nearly empty column-grid floor = mechanical penthouse level |

The model uses the **OSM ring** for the footprint (aerial overlay fits it within ~1 m).

OSM ring (22 edges; outward bearing): 0 + 21 SE corner bump; 1 E face S part (116, 58 m,
faces a courtyard and the pedway junction); 2-8 E-face notch and stair bump; 9-11 E face N part
(116, 87 m, parking in front); 12 NNE face of the NE block (25, 39 m); 13 notch wall and
14 N face: **party walls shared with HMRB** (way/487856207); 15-19 W face facing HRIC;
20 S face (206, 89 m, next to the hospital).

## Massing

- **Body** [seen E-N, NNE]: OSM ring extruded to **18.5 m**, grey-tan precast. Photo
  measure (KartaView, ground windows ~2.5 m as scale, ~8 px/m): body 17-19 m.
- **Piers**: NE corner (vertex 12, UCalgary sign) and vertex 13 (tower at the HMRB junction)
  [seen], top **21 m** (about 2.5 m above the body in both photos; the first pass had 30 m).
  Wide pier at the vertex-11 jog, body height [seen KartaView]. SE bump (0), 20, 15, 8
  [inferred from plan stair cores].
- **NNE face (edge 12)** [seen hero]: deep full-height recessed bays (dark glazing) between
  5 m beige piers 2.5 m proud. The first pass had put these on edge 1.
- **P1 grey metal level** [seen E-N, hero; extent from aerial]: OSM ring inset 2 m minus the
  atrium strip and the NE block, 18.5-29.5 m. Lower 3 m light grey, upper part dark grey
  horizontal metal. Top height 29.5 m [inferred: above the photo frames]. The KartaView view
  suggests a sloped light band at its base; drawn vertical.
- **Atrium** [seen aerial]: 10 m glazed strip inside the ring along edges 13-14 (party walls
  with HMRB), drawn as glass at body-roof height. Its slope is [inferred].
- **NE block roof** [seen aerial, hero]: open mechanical yard behind a vertical-rib screen
  along edges 10-12 (18.5-24.5 m), plus a white penthouse with four fans (29 x 18 m,
  centre (44, 38), +5 m).
- **Roof duct** [seen aerial]: silver duct from (-3.5, -34.6) on the P1 roof to the NE yard.
  Other ducts, three pyramid skylights and roof steps are not modelled.

## Faces

- **E face N part (edges 9-11)** [seen KartaView, hero]: ground windows z 0.8-3.6, blank,
  second window row z 5.8-8.6, dark louvre band z 9-13.5, blank precast to 18.5 m. The
  left (south) part has no louvre band in the photo; modelled continuous.
- **NNE face (edge 12)** [seen hero]: recessed bays, see Massing.
- **E face S part (edge 1), S face (20), W face (15-19), SE bump** [inferred]: same bands as
  the E face N part. The S and W faces are hemmed in by the hospital and HRIC.
- **N face and notch wall (13, 14)** [seen aerial]: party walls with HMRB, not visible.
- **Roof** [seen aerial]: flat grey membrane.
- Not modelled: skywalks and pedways (Lot 6, Lot 8, hospital), entrances, signs.
