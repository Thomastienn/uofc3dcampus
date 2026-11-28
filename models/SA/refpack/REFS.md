# SA reference pack

Science A, University of Calgary (opened 1960 as the Science and Engineering Building; now
Chemistry). 731 Campus Place NW. One of the two oldest buildings on campus.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from `plans/`. **[inferred]** =
deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973045
(51.079107, -114.1280777). z = 0 is the floor of storey 01.

## Photos

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ../refs/ref1_jgcab_ms.jpg | CC BY-SA 4.0 (Jgcab, Commons) | NW long face plus roof; from ~110 m NNW, ~45 m up (Earth Sciences upper floor, fitted) | 2 storeys of vertical glazed bays between light precast piers, ~16 bays; parapet; 3rd-storey block with blank precast-panel NW face; long rooftop greenhouse along the NW edge; taller glass house behind it; mechanical units on the 3rd-storey roof; grey membrane roof |
| ../refs/view_only/vo_ucalgary_se.jpg | All rights reserved (UCalgary) | SE long face, raking view from the SSW on the lawn | Same bay system: paired windows with blue-grey spandrels between square light precast panels; 2 storeys above grade; thin dark roof fascia; one bay of coloured glass mosaic |

Coverage: NW face 1 committable. SE face 1 view only. NE and SW ends: no photo. Roof: ref1 (oblique).

Searched: Commons (search, Category:University of Calgary and Buildings of..., geosearch 250 m),
UCalgary facilities and history pages, web search. Flickr search pages list a "Science A building"
photo (benlarhome, all rights reserved) but the images could not be fetched (bot check).
Openverse skipped (Cloudflare).

## Plans (`plans/`)

`extract_plans.py SA`: 01 and 02 match OSM (footprint IoU 0.92). B1 is the basement (not modelled).
**F03 is misplaced** in `data/layout.json` (IoU 0.28): its cores (elevators 319X, 332X, stair 343Y)
sit at world (-8.7, +12.45) m from the same cores on 01/02/B1 (141X, 132V, 143Y) at the same
scale and rotation. `build.py` shifts the F03 outline by model (+8.71, +12.38) m. `plans/03.png`
still shows the unshifted sheet. After the shift the F03 NW edge runs 1.3 m inside the NW wall.

| Level | Area m² | Use | z (m) |
|---|---|---|---|
| B1 | 4641 | basement | -4.2-0 [inferred] |
| 01 | 4188 | full footprint | 0-4.2 |
| 02 | 4220 | full footprint | 4.2-8.4 |
| 03 | 1461 (shifted) | partial: NE block + SE strip + SW wing, greenhouse 310A-D, hatched hole | 8.4-12.6 |

## Massing and materials

- Footprint: OSM ring [plan]. 2 storeys [seen ref1, vo]. Storey height 4.2 m [inferred, lab building; ref1 fit consistent].
- Facade, all faces: light precast piers with glazed bays (curtain_grey) on a 4.75 m pitch, bay half the pitch wide, each storey [seen NW ref1, SE vo]; ends NE and SW use the same system [inferred].
- Parapet 0.6 m, grey cap [seen ref1]. Roof grey membrane [seen ref1].
- Entrances: storefront on the SE face near the E end and at the SW end centre [plan notches; doors inferred].
- 3rd storey opaque block (rooms 301-317): blank precast on the NW face [seen ref1]; punched windows on the other faces [inferred]; parapet 0.4 m.
- Greenhouse strip (310A-D) along the NW edge, glass, eaves 12.0 m [seen ref1, plan].
- Hatched F03 hole: modelled as a taller glass house (eaves 12.8 m) [seen ref1 as a raised glass/dark-panel roof behind the strip; extent plan].
- Mechanical box 7 x 5 x 2.4 m on the NE block roof [seen ref1, size and place inferred].
- Not modelled: coloured glass mosaic bay on the SE face (no trim tile), small rooftop units, basement light wells.
