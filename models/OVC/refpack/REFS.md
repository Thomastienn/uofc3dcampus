# OVC reference pack

Olympic Volunteer Centre (OVC), University of Calgary, 1833 Crowchild Trail NW. Built 1984-85
for the 1988 Winter Olympics at the north end of McMahon Stadium. Two storeys: offices and
meeting rooms on F01, a hall/lounge (Red & White Club, now "Stamps House") on F02 looking
onto the field. Houses Parking and Transportation Services.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from `plans/`.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4987383
(51.0712608, -114.1221265). z = 0 is F01.

## Photos

| File | Licence | View | Shows |
|---|---|---|---|
| ../refs/ref1_roof_soloviev.jpg | CC BY 4.0 (Quintin Soloviev) | near-nadir drone, NE face at top | whole roof, mech box, red coping, canopy, decks |
| ../refs/view_only/vo_uc_aerial.jpg | UCalgary, view only | oblique from S over the field | SE face, canopy, F02 glazing, end drums |
| ../refs/view_only/vo_esri_z19.jpg | Esri imagery, view only | satellite | roof, footprint check vs OSM |

No free or view-only ground photo of the NW, NE or SW faces was found (Commons McMahon Stadium
category and geosearch, UCalgary pages, Flickr search page, contractor pages).

## Footprint and plans

- OSM way/4987383 matches the roof in ref1 and the satellite within ~1 m [seen].
- Main box: OSM corners W (-39.9, 21.8), N (8.5, 44.7), E (22.9, 14.4), S (-25.9, -8.8);
  53.5 x 33.5 m, long axis ~25 deg north of east [seen].
- Rest of the OSM ring: an 8 m strip along the SE face plus two wedge decks at its ends, out to
  ~16 m from the box [seen roof, plan].
- F01 plan/OSM IoU 0.90 (fine). F02 IoU 0.73: the F02 sheet is shifted about -4.5 m in x
  (centroid offset [-4.47, 0.31] m); after +4.5 m it lines up with F01 and OSM. Only OSM is used
  for geometry; the F02 offset only matters for the link stub below [plan].

## Massing

- Two storeys over the whole footprint [plan: F01 and F02 both cover the OSM ring].
- Storey heights F01 0-4.2 m, F02 4.2-8.6 m, parapet to 9.2 m [inferred: no storey line
  measurable; tall F02 hall in the interior photo on the UCalgary page].
- Rooftop mechanical box ~5 x 20 m on the NW half of the roof, 2.4 m tall [seen plan position
  in ref1; height inferred].
- Red metal coping on the parapet [seen ref1, vo_uc_aerial].
- SE strip (8 m deep): F02 glass face ~6 m out from the box; curved
  canopy from the parapet top down to an eave at ~7.3 m, 44 m long, ending ~5 m short of each
  box corner [seen ref1, vo_uc_aerial]. Canopy face white with the "TELUS Patio" sign today
  (red "ROGERS" in the older UCalgary aerial) [seen].
- Balcony slab with railing at F02 level in front of the F02 glass; dark recessed F01 glazing
  below [seen vo_uc_aerial]. Exact set-back depths [inferred].
- End decks at F02 level with concrete walls/rails; the real ones are curved drums (glazed at
  the NE end) - modelled as the OSM wedges [seen shape, simplified].
- F02 link toward the east grandstand: ~2.4 m wide spur in the F02 plan, ~10 m long; only the
  5.5 m half nearest OVC is modelled, as a deck-level walkway [plan, inferred form].

## Faces

- SE (field) face: canopy, glazing, balcony [seen vo_uc_aerial, ref1].
- NW (parking) face: light beige precast with punched windows on both storeys, storefront
  entrance mid-face [inferred].
- NE and SW end faces: same precast with windows [inferred].
- Ground: flat at F01 all round [inferred; the field side may sit slightly lower].
