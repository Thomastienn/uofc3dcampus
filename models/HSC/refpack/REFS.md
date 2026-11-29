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
