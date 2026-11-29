# EDT reference pack

Education Tower, University of Calgary, building 19 (Werklund School of Education). 1960s
precast tower, one of the first main-campus buildings; interior restacked 2016 (GROUP2), exterior
unchanged. Joined to the Education Classroom Block (EDC) on the SW by a glazed entrance wing and
to Scurfield Hall (SH) on the NE by a level-2 link.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen. View-only photos are marked (vo).

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973049
(51.0770662, -114.126119). z = 0 is the ground floor (01).

## Photos

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/ref1_aerial_qyd.jpg | CC BY 2.5 | SW + SE faces and roof; winter aerial from the SSW | Cream precast tower, punched-window grid on both faces, flat roof, white penthouse box, EDC in front, SH link at right |
| ../refs/view_only/vo_esri_aerial.jpg (vo) | Esri | Roof top-down (tower leans NW in the image) | Roof membrane with a perimeter path; penthouse ~19 x 10 m: roofed NW part with a vent, open screened enclosure SE of it; NE and SE faces with window grid |
| ../refs/view_only/vo_flickr_97067591.jpg (vo) | all rights reserved | SW face square-on, from the SW over EDC | ~17-18 window bays, fins rising slightly above the parapet, penthouse and antennas |
| ../refs/view_only/vo_ucal_hero_davebrown.jpg (vo) | all rights reserved | From below at one corner | Blank white end face with one vertical groove; long face with fins and punched windows |
| ../refs/view_only/vo_group2_restack1.jpg (vo) | all rights reserved | Entrance wing SE face, night | Glazed ground floor with two door sets, 2-storey curtain wall above, flush |
| ../refs/view_only/vo_flickr_50420182436.jpg (vo) | all rights reserved | Two faces from below (identity probable) | Same punched-window precast grid |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| SW (long, 31.6 m) | 1 (ref1) | 1 (flickr 97067591) |
| SE (short, 23 m) | 1 (ref1) | 1 (Esri, oblique) |
| NE (long) | 0 | 1 (Esri, oblique) |
| NW (short) | 0 | 1 (hero; face identity [inferred]) |
| Roof | 1 (ref1) | 1 (Esri) |
| Entrance wing SE | 0 | 1 (GROUP2 night) |
| Entrance wing NW, NE annex | 0 | 0 |

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py EDT`. Source `data/EDT.json` (UCalgary wayfinding).
Plan/OSM IoU: 01 0.899, 02-03 0.935, 04-14 0.773 (the tower rectangle alone; OSM also holds the
wing and the NE annex, so this is expected), 15 0.099, B1 0.616 (the basement runs SW under EDC).
"footprint/OSM 0.72" is the union with B1, not a placement error. 01-14 sit on OSM within ~0.5 m:
**no correction** (unlike EDC F04).

| Level | Use |
|---|---|
| B1 | basement, not modelled |
| 01 | tower + wing + NE annex (9.6..17.5, 3.2..13.3) + small NW vestibule on the wing |
| 02, 03 | tower + wing (rectangle 16 x 9 m between the tower SW face and EDC) |
| 04-14 | tower rectangle 31.6 x 23.0 m, long axis 29.8 deg W of N |
| 15 | penthouse 19.2 x 10 m. **Misplaced**: centroid (15.7, 1.05), partly outside the tower. The Esri roof puts it on the tower centre, so build.py moves it by **(-12.2, -2.45) m** to (3.5, -1.4) |

## Massing

- Storeys: 14 above grade (F01-F14) [plan]. Total height to the penthouse top 53.6 m [City 3D].
  Ground storey 4.25 m and 13 x 3.5 m above [inferred]: main roof 49.75 m, parapet 0.75 m.
  3.5 m agrees with the window-row pitch vs face width in vo flickr 97067591 (0.15 m/px).
- Tower faces SW, SE, NE: light cream precast, one narrow punched window per 1.75 m bay, every
  storey [seen ref1, vo]; drawn with `precast_punched_25` compressed to 1.75 m bays. Bay width
  approximate [seen vo]. Fins above the parapet not modelled.
- NW end face: blank precast with one vertical groove [seen vo hero]. Which end the hero shows is
  [inferred]: SW, SE and NE all show windows in ref1/Esri, so the blank end must be NW.
- Ground storey of the tower: same window grid as above [inferred].
- Penthouse: roofed NW part 11.2 x 10 m to 53.6 m, open screened enclosure 7.9 x 10 m, 3 m walls
  [seen Esri, ref1]; wall heights [inferred]; light metal walls [inferred, white in ref1].
- Roof: membrane [seen Esri].
- Entrance wing (F02/F03 outline): 2-storey curtain wall 4.25-11.25 m on a glazed ground floor
  [seen vo GROUP2 on SE; NW face inferred], roof 11.25 m with 0.5 m parapet [inferred]. The SE
  ground line follows F02, not F01 (F01 is 1.7 m further out; the photo shows it flush).
- **EDC overlap**: EDC already models a 1-storey "link" 0-4.2 m high from its NE wall out to 4.0 m,
  which is really the SW end of this wing. EDT's wing therefore stops 0.05 m off EDC's wall above
  4.25 m and 4.05 m off it below; no shared volume, no coplanar faces.
- NE annex under the SH link: one storey to 3.8 m, grey glazing [plan; height and cladding
  inferred]. The SH link itself (z 3.9-8.3) is modelled in full by SH (its end reaches ~0.6 m
  into the tower), so EDT adds no link geometry.

## Cameras

ref1: fitted from 5 points (3 parapet corners W, S, E; S corner at 25 m and at ground), rms
12.3 px. Near-affine view: the fit runs out to ~3.9 km with a long lens, so `closer()` slides
the camera along its axis to 1.5 km and shortens the lens to match (beyond the 3000 m clip).
vo flickr 97067591: 4 coplanar points on the SW face, rms 0.3 px (guess-driven).
vo GROUP2: camera placed by hand.
