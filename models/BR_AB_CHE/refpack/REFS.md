# BR_AB_CHE reference pack

Enclosed bridge from Craigie Hall block E (CHE) south over University Way NW to the N tip of the
Art Building / Art Parkade (AB). OSM way/1323994778: building=bridge, building:min_level=1,
building:levels=2, level=1, layer=1; indoor footway way/25619432 runs along it. University Way
(way/1323994776, tunnel=building_passage) passes under it.

**CHE already models the N half** (models/CHE/build.py `BRIDGE`, cut on a skewed line A-B).
AB models only the root bump at its N tip (AB REFS). This model is the S half between them.

## Sources

| File | Source | Licence | Shows |
|---|---|---|---|
| ../refs/view_only/vo_esri_sat.jpg | Esri World Imagery, 70 m square | proprietary, view only | Gravel roof in two segments, ~6 m wide, shadow to the W, road passing under it |
| refpack/osm.json | OpenStreetMap ways 1323994778, 25619432 | ODbL | Footprint, level |
| (not kept) | Google Street View May 2014, pano 51.0759678,-114.1304697 h80-105 (University Way, W of the bridge) | proprietary, view only | This half side-on: one clear span over the road, cream band, glass ribbon with dark mullions, mauve-grey upper fascia, lands on AB |
| models/CHE/refpack/plans/01.png, 02.png | UCalgary plans (via CHE) | read only | F02 corridor 201Z runs to the S tip; F01 has a stair there |

No committable ground photo found (Commons geosearch 200 m: none of the bridge).

## Massing

- Plan: from CHE's cut edge A-B (CHE frame (6.67, -38.56), (0.58, -40.49)) along both OSM long
  edges (6.2 m apart) to the OSM end nodes shared with the parkade, moved 0.45 m on along the
  axis: AB.glb's N face is 0.3 m past those nodes, so the end sits 0.15-0.2 m inside it
  [osm, measured on the models]. Both ends open (except one short AB edge, below).
- Levels: on CHE floor 02 (layout CHE/F02 4.0), read from CHE's half so the two halves read as one
  bridge: soffit CHE z 3.0, glass 4.9-6.9, roof 7.9 (CHE `Z_BR*`) [CHE: lidar, bands seen sv6].
  The 2014 SV gives band : glazing : upper fascia 57 : 87 : 47 px (band ~1.4 m if the glazing is
  2.2 m), thinner than CHE's 1.9 m band: not changed, it would break the join [seen SV 2014].
  Evidence for 02: OSM tags the bridge level=1 (Craigie Hall 02) [osm], the CHE 02 corridor 201Z
  runs to the bridge root [plan], and University Way passes under it: the 1 m DTM gives
  1106.6-1107.9 m ASL there. At CHE 01 the soffit (1106.8 m ASL) sat on the road; at 02 it is at
  CHE z 3.0 [osm, DTM]. Viewer y: soffit 2.4, deck 3.4, roof 7.3 (model z 5.57 / 6.57 / 10.47 on
  G0 -3.17). At the AB end this lies inside the parkade's N-tip wall (AB z 0-17.1); AB storeys
  are inferred (3.2 m), so the matching parkade level is not checked [AB].
- AB joint: rays along the axis at soffit, mid and roof height hit AB's N face 0.18-0.2 m inside the
  open end along the whole end. The last 0.15 m of edge E17-E16 is 0.14 m outside AB's side face,
  so that end edge is walled (inside AB, hidden) to avoid a slit [measured on the models].
- No piers: one clear span over University Way between CHE's columns and AB [seen SV 2014; roof
  shadow unbroken, Esri]. A cream column or portal stands under the AB end beside the dark glass
  stair tower; not modelled (unclear whether it is AB's) [seen SV 2014].

## Faces

- archkit tiers, .blend kept; parts and materials as CHE's half (bridgekit `pedway`): cream
  precast band, clear glass ribbon with black mullions on 1.5 m, cream upper fascia with coping,
  ribbed dark soffit; lo merged like CHE [seen SV 2014, CHE sv6].
- Colours [seen sv Jul 2026, sv_W_zoom/sv_E_zoom]: band taupe-grey (cf_concrete_grey), fascia dark brown-grey
  (cf_mullion_bronze), mullions dark grey (cf_metal_dark). CHE's half is still cream/black, so a colour seam sits at
  the cut A-B; fixing CHE is out of scope here. Window rhythm 1.5 m bays, ribbon ~1.2-1.5 m [seen sv Jul 2026].
- Entrances: none on this bridge, no door leaves visible in any of the 6 shots [seen sv Jul 2026]. Both ends open into CHE/AB.
- [inferred]: steel truss diagonals behind the glass (interior, left out); ~3 slim columns under the span at the
  road edge (2026 SV) probably belong to CHE's N part, so "no piers" in this model stays [seen sv 2014] but is
  contradicted by 2026 imagery if the columns are under this half; tan stair tower at the S landing is AB's.
- Roof: gravel [seen Esri].

## How z = 0 is set

The viewer stands every model at `baseY(code)` (viewer/src/main.ts): the building's ground-floor
height from `data/terrain.json` `buildings`, or, for codes not in that table (all `BR_*`), the
terrain height at the model origin (viewer/src/map/ground/terrain.ts `y()`, 16 m grid). So in this model
z = 0 is the viewer terrain at the origin, `G0` in build.py (a port of `y()`), and every
neighbour level is converted with that neighbour's own base: z = base(code) + z_local - G0.
The deck therefore meets the neighbour floors exactly as the viewer draws them. If
`data/terrain.json` is regenerated, rebuild this model (build.py reads it at build time).
