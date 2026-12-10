# EDT reference pack

Education Tower, University of Calgary, building 19 (Werklund School of Education). 1960s
precast tower; interior restacked 2016 (GROUP2), exterior unchanged as of the 2026 Street View.
Joined to the Education Classroom Block (EDC) on the SW by a glazed entrance wing and to
Scurfield Hall on the NE by the level-2 skybridge `models/BR_EDT_SH` (not modelled here).

Marks: **[seen]** visible in a photo, **[lidar]** NRCan HRDEM 2020 DSM, **[sat]** Esri aerial,
**[plan]** UCalgary floor plans, **[inferred]** deduced. (vo) = view-only source.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973049
(51.0770662, -114.126119). z = 0 = ground floor (01), ~0.1 m above the LiDAR datum.
Tower axes: long axis 29.8 deg W of N; u along it (NW +), v across (NE +), centre (4.0, -2.2).

## Sources and dates

| Source | Date | Shows |
|---|---|---|
| ../refs/ref1_aerial_qyd.jpg (CC BY 2.5) | ~2006, winter | SW + SE faces, roof, penthouse from the SSW |
| Street View sv_se (vo), UC Geospatial photo sphere | Jul 2026 | SE face square-on, wing SE face, plaza |
| Street View sv_ne (vo), UC Geospatial | Jun 2026 | NE face, skybridge, ground floor under it |
| Street View sv_w / sv_w150 (vo), UC Geospatial | Jun 2026 | SW face above the wing, wing NW face, terrace |
| Street View NW side (vo) | Jun 2026 | blocked by spruces; one pano rendered black |
| Esri World Imagery (vo) | recent | roof, penthouse, NE/SE faces (leaning) |
| NRCan HRDEM 1 m LiDAR (vo) | 2020 | all heights |
| Floor plans `data/EDT.json` | current | footprint, storeys, perimeter offices on all 4 faces |

## Massing

| Part | Value | Mark |
|---|---|---|
| Tower | 31.6 x 22.8 m, F01-F14 | [plan] |
| Ground storey | 4.25 m (= BR_EDT_SH deck) | [inferred] |
| Upper storeys | 13 x 3.49 m, roof 49.6 | [lidar 49.7] |
| Parapet top | 50.45 | [inferred] |
| Penthouse, roofed NW part | u -1.5..10.8, v -5.6..6.0, roof 57.7 | [lidar 57.7-58.0, sat] |
| Penthouse step SE of it | u -5..-1.5, roof 54.6 | [lidar 55-56 ramp; shape inferred] |
| Screened yard | u -11.3..-5, screens to 54.0, open top, units inside | [lidar 53-54, sat] |
| Entrance wing | roof 11.85, parapet 12.45 | [lidar 12.5-12.6] |
| NE annex under skybridge | roof 3.75 (BR_EDT_SH soffit 3.8) | [plan; height inferred] |

The old model's penthouse top (53.6 m, City 3D point) was the yard screens; LiDAR puts the
roofed part 4 m higher. ref1 (~2006) shows a lower-looking penthouse; LiDAR (2020) trusted.

## Facades (all four faces alike) [seen SE, NE, SW; NW inferred]

- Light cream precast; full-height precast fins every 3.0 m, 0.25 m wide, 0.32 m deep, from
  the ground to just above the parapet [seen].
- Two narrow windows per fin bay (0.9 m wide, 1.5 m apart), every storey: sill 1.0, head 2.6
  on F02-F14; taller ground windows 0.9-3.3 [seen]; recessed ~0.22 m [inferred]; glass grey-green.
- Long faces (NE, SW): 10 bays, 0.8 m end panels. Short faces (SE, NW): 5 bays, 3.9 m blank end
  panels [seen SE; NW inferred from the plan offices and symmetry].
- SW face: no windows behind the wing (z < 12.45); NE face: no ground windows behind the annex,
  none at level 02 where the skybridge enters (u 19.4-24.1); fins there start above the
  annex / bridge roof.
- Faceted precast spandrel panels and corner grooves: not modelled.

## Entrance wing [seen SE Jul 2026, NW Jun 2026]

- Upper: 2-storey curtain wall (black mullions ~1.25 m, two transoms) between a cream beam
  (4.25-4.85) and a cream fascia (11.65-12.45).
- SE ground: cedar slat panel (signage omitted) then glazed doors near the tower.
- NW ground: glazed storefront, two door sets, small canopy [canopy inferred].
- Clipped against EDC: upper part stops 0.05 m off EDC's NE wall, ground part 4.05 m off it
  (EDC models that half of the link).

## Roof [sat, lidar]

Light membrane, penthouse light metal walls (louvre bands on the long walls [inferred]),
vent on the penthouse roof, two units in the yard [inferred size].

## Cameras

ref1: fitted from 5 points, slid to 1.5 km by `closer()`. Street View cameras via `ak.sv_cam`
(headings corrected by eye; photo-sphere positions are approximate, so scale differs).
`vo_top`: straight down from 700 m for the roof check.

## Entrances (ak.entrance)

OSM entrance nodes (model frame, all `door=double`, level 0): (-18.0, -3.1) wing NW face, wheelchair
yes; (-8.8, -8.6) wing SE face, limited; (-18.3, -13.8) wing S corner, limited; (15.5, 3.4) annex SE end;
(10.1, 12.8) annex NW end. Positions [OSM]; looks [inferred] unless noted.
- Wing NW face (main): two glazed door pairs (4 leaves), brass/gold frames, no visible transom over the
  leaves, bronze-brown curtain mullions above, flush approach, no steps/ramp [seen NW Jun 2026]; small
  canopy [inferred, slab overhang seen]; recess 0.3 m [inferred].
- Wing SE face (plaza): two glazed pairs flanking a cedar slat wall under the glass volume, dark frames
  [seen SV mid Jul 2026]; right pair = OSM node (-8.8,-8.6) [position OSM, look seen], left pair position
  [inferred by eye]; grey sign panels and lettering omitted.
- Wing SW face near the S corner (OSM node -18.3,-13.8): glazed pair in the cream wall [inferred]. sv_sw
  deep arcade bays are board-formed grey concrete of a neighbouring block, not EDT: not modelled.
- Annex SE end wall (OSM 15.5,3.4): glazed pair, brass frames, projecting cream surround 0.5 m wide x
  0.35 m deep, sign band above, flush walk, no steps [seen SV se / face_e Jun 2026].
- Annex NE wall (OSM 10.1,12.8): door not visible in SV ne; kept from OSM [inferred].
- Tower N face: no photo [inferred].
- Facade check [seen]: cream precast with vertical piers and tall slim recessed window pairs matches
  sv_face_s / sv_face_e (~0.9 m windows, 3 m bay); wing upper curtain wall now bronze mullions.
- Cmp: before | after `renders/ent_NW_before_after.jpg`; SV cmp renders in `renders/view_only/` (not committed).
