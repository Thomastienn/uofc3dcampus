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
| ../refs/ref1_jgcab_ms.jpg | CC BY-SA 4.0 (Jgcab, Commons) | NW long face plus roof; from ~110 m NNW, ~45 m up (Earth Sciences upper floor, fitted) | 2 storeys of vertical glazed bays between light precast piers, ~16 bays; roof edge band; 3rd-storey block with blank precast NW face, a raised rear tier with louvres on its NW face and a penthouse box; gabled greenhouse range along the NW edge; a 2nd, slightly taller gabled range behind it (dark shade panels on its NE half); grey membrane roofs |
| ../refs/view_only/esri_z19.jpg | Esri World Imagery (view only) | roof, vertical | Two parallel gabled glass ranges (NW edge and the F03 "SW arm"); plain roof with units between them; NE block with a raised penthouse; NE part in a tower shadow |
| ../refs/view_only/vo_ucalgary_se.jpg | All rights reserved (UCalgary) | SE long face, raking view from the SSW | Window over blue-grey spandrel per storey between square light precast piers; thin projecting roof slab; coloured glass mosaic bay near the SW end |
| ../refs/view_only/vo_campus_141209.jpg | All rights reserved (UCalgary, 2014) | SE main entrance, close | "SCIENCE A" sign; glass mosaic over the upper storey; white canopy over the entrance; slab eave |
| ../refs/view_only/vo_restoration_rendering.jpg | All rights reserved (UCalgary, 2025 restoration rendering) | SE face from the S lawn | Same massing after the 2025-26 envelope restoration (panels reused, windows replaced): mosaic + canopy entrance in the 3rd bay from the S corner, deep eave, pale spandrels |

Coverage: NW face 1 committable photo. SE face 3 view only (2 photos, 1 rendering). Roof: ref1 and
satellite. NE and SW ends: no usable photo (only the SW corner edge in the rendering).

Searched: Commons (search, Category:Buildings of the University of Calgary incl. the Daderot CC0 set,
UofC-Aerial.JPG: too far and snow-covered), UCalgary facilities, history, archives and news pages,
web search (names, address, departments, restoration), KartaView (1 far photo only), Esri World
Imagery z19. Flickr pages: bot check. Openverse skipped.

## Heights (City of Calgary 3D Buildings, struct_id 1557076)

Ground 1105.06 m (W corner) to 1110.16 m (SW end); rooftop max 1123.33 m, located near the NE end of
the 2nd greenhouse range / NE block. ST next door has storey 01 at ~1106.5 m. Photo-measured on ref1
(fitted camera, storey lines): roof line 9.0 m, block parapet 13.0 m, rear tier ~14.0 m, penthouse
top ~16.5 m. Taking the LiDAR max as the penthouse top puts storey 01 at ~1106.9 m ASL, so the grade
falls ~1.8 m below storey 01 at the W corner (plinth to -2.0 m in the model). The 1110.16 m point is
3.3 m above storey 01; unexplained (berm, stair or noise) [inferred].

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

- Footprint: OSM ring [plan]. 2 storeys [seen ref1, vo, rendering]. Storey height 4.2 m [ref1 fit: roof line 9.0 m].
- Facade, long faces: light precast piers with bays half the 4.75 m pitch wide; each storey a
  1.2 m blue-grey spandrel under a window [seen NW ref1, SE vo + rendering]. NE and SW ends use the
  same system [inferred].
- Roof edge: thin slab (8.6-9.0 m) overhanging 1.0 m, grey fascia, light soffit [seen SE vo, rendering; NW ref1 band].
  Roof grey membrane [seen ref1, satellite].
- Main entrance: SE face, 3rd bay from the S corner (the 4.25 m OSM segment, plan notch): storefront,
  white canopy, coloured glass mosaic over the upper storey [seen vo, rendering]. Second entrance
  near the E end of the SE face [plan notch; door inferred].
- 3rd storey NE block (rooms 301-317), parapet 13.0 m: blank precast NW face [seen ref1], punched
  windows on the other faces [inferred]. Raised rear tier to 14.0 m, 3 m back from the NW face,
  louvres on its NW face [seen ref1; extent to the SE inferred]. Penthouse box 6 x 5 m to 16.4 m
  [seen ref1, place from satellite].
- Greenhouse ranges [seen ref1, satellite]: NW range (310A-D) glass walls to 11.4 m, gable ridge
  12.9 m; 2nd range on the F03 "SW arm" (36 x 9.7 m) to 10.9 m, ridge 12.2 m, then a 7.9 m opaque
  link to the block [satellite; link height inferred = block].
- The hatched F03 area between the ranges is main roof with rooftop units [satellite]; no glass house.
- Not modelled: rooftop units, dark shade panels on the 2nd range, basement light wells, the W-corner
  grade drop beyond the plinth.
