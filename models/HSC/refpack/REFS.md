# HSC reference pack

Health Sciences Centre, University of Calgary Foothills campus, 3330 Hospital Drive NW.
Completed 1972 (opened as the Health Sciences Building, campus start 1975). Architect:
Culham Pedersen Valentine. Contractor: CANA (Calgary's first construction-management
contract). About 600 000 ft2 (55 700 m2), described as "four-storey" with **interstitial
construction** (service floors between the lab floors), precast and cast-in-place concrete
plus structural steel (CANA project page, text only).

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from `plans/`.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/487856206
(51.0659451, -114.133977).

## Photos

Committable: **none found.** View only (gitignored):

| File | Source | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|---|
| ../refs/view_only/vo_uc_hero.jpg | UCalgary facilities HSC page (hero) | University of Calgary | All rights reserved | **SE corner**: S face at left, E face (S part) at right; from the SE at ground, ~50 m, wide lens | Beige precast body, wide SE corner stair-tower pier with the UCalgary sign, grey metal top level, S-face window rows and dark louvre grilles, E-face deep recessed bays, taller pier at the E-face notch, glass pedway to a parkade beyond |

Orientation of vo_uc_hero is [inferred]: a SW-corner reading puts the long face on the
wrong side, and the right face ends after ~58 m in a taller tower, which matches the OSM
E-face notch (edges 2-8). The far-right building with the "P" sign is taken to be the
parkade east of HSC (FMC Lot 9 side).

Searched with no usable HSC exterior: Wikimedia Commons (full text and categories; API
rate-limited at times), Openverse (Flickr + Commons, all licences; only Foothills Hospital,
HMRB/HRIC and campus distance shots), UCalgary facilities / campus / Cumming School pages
and news, UCalgary Digital Collections (403 to scripts), CANA project pages (only HMRB-like
brown precast images), web search. Candidate CC BY photo
https://www.flickr.com/photos/22807534@N02/4367184272 (eileenmak, glass barrel vault with
beige precast caps and a grey metal block behind) may show HSC's grey top level behind
HMRB, but the building is not identified, so it is not used.

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py HSC`. Levels B1, G1, 01, 02, P1, all polygons.

| Level | Area m2 | IoU outline/OSM | Notes |
|---|---|---|---|
| B1 | 15074 | 0.870 | basement, not modelled |
| G1 | 14571 | 0.879 | full footprint; plan footprint/OSM IoU 0.917, centroid offset (-1.8, 1.9) m |
| 01 | 13434 | 0.882 | full footprint, interior holes (double-height rooms) |
| 02 | 12989 | 0.852 | as 01, holes near (-39, 3) and (-58, 11) |
| P1 | 14257 | 0.926 | nearly empty column-grid floor = mechanical penthouse level over the whole footprint |

IoU 0.85-0.93 with a 1.8 m centroid offset: plans are placed a little off; the model uses the
**OSM ring** for the footprint. No section data: heights come from the photo (below).

OSM ring (CCW, 22 edges; outward bearing): 1 E face S part (116, 58 m); 2-8 E-face notch
and stair bump; 9-11 E face N part (116, 87 m); 12 NE short face (25, 39 m); 13 notch wall
(296, 43 m); 14 N face (25, 85 m, HMRB beyond); 15-19 W face with a notch near HRIC
(~296, 112 m); 20 S face (206, 89 m); 21 + 0 SE corner bump (pier).

## Massing

- **Body** [seen S, E-south; inferred elsewhere]: OSM ring extruded to **18.5 m**, beige
  precast. Ratio read on the SE pier (beige top / pier top = 0.62).
- **P1 grey metal level** [seen S; plan extent]: OSM ring simplified 2 m and inset 2 m,
  18.5-29.5 m. Lower 3 m lighter grey with small dark openings, upper part grey horizontal
  metal panels; vertical-rib screen at the E edge [seen]. Drawn vertical (no slope).
- **Stair-tower piers**: SE corner (OSM bump, ~14 m along S x 8 m) [seen], rising to about
  the P1 top (30 m). Piers at vertices 20 (SW), 15 (NW), 13, 12 (NE block) and 8 (E notch)
  [inferred from plan stair cores at the corners and the tall pier seen at the E notch].
- Storeys: G1 0-~7, 01 ~7-~12.5, 02 to 18.5 with interstitial floors [inferred from window
  rows and the CANA text], P1 18.5-29.5.

## Faces

- **S face (edges 20-21)** [seen]: ground windows z ~1.4-4 m, blank band, a row of narrow
  blue vertical slot windows z ~7.8-10.6, dark horizontal louvre grilles z ~12-16.5 in two
  ~15 m panels per half, blank precast to 18.5 m; one flat pilaster at mid-face. Modelled as
  continuous bands (`precast_punched_25` / `cream_precast` / dark `louvres`).
- **E face S part (edge 1)** [seen]: deep full-height recessed bays (dark glazing) between
  wide beige piers about 2.5 m proud; modelled as `curtain_grey` plus `cream` boxes.
- **E face N part, N, NE block, W faces** [inferred]: same bands as the S face.
- **Roof** [inferred]: flat membrane on P1 and on the 2 m ledge.
- Not modelled: pedways/links to HMRB (N), HRIC (W) and the parkade, entrances.
