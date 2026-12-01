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
| models/CHE/refpack/plans/01.png, 02.png | UCalgary plans (via CHE) | read only | F02 corridor 201Z runs to the S tip; F01 has a stair there |

No ground photo found (Commons geosearch 200 m: none of the bridge).

## Massing

- Plan: from CHE's cut edge A-B (CHE frame (6.67, -38.56), (0.58, -40.49)) along both OSM long
  edges (6.2 m apart) to the OSM end nodes shared with the parkade, moved 0.45 m on along the
  axis: AB.glb's N face is 0.3 m past those nodes, so the end sits 0.15-0.2 m inside it
  [osm, measured on the models]. Both ends open (except one short AB edge, below).
- Levels: on CHE floor 02, equal to CHE's half so the two halves read as one bridge: deck CHE
  z 4.35 (F02, CHE `Z1`), soffit -0.6, window band 0.6-2.8, roof 3.6 above it [CHE, inferred there].
  Evidence for 02: OSM tags the bridge level=1 (Craigie Hall 02) [osm], the CHE 02 corridor 201Z
  runs to the bridge root [plan], and University Way passes under it: the 1 m DTM gives
  1106.6-1107.9 m ASL there. At CHE 01 the soffit (1106.8 m ASL) sat on the road; at 02 it is at
  1111.15 m ASL, 3.25-4.55 m over the road [osm, DTM]. Viewer y: soffit 1.85, deck 2.45, roof 6.05.
  At the AB end this is AB frame z 7.45-11.65, inside the parkade's N-tip wall (0-17.1); AB storeys
  are inferred (3.2 m), so the matching parkade level (about 3-4) is not checked [AB].
- AB joint: rays along the axis at soffit, mid and roof height hit AB's N face 0.18-0.2 m inside the
  open end along the whole end. The last 0.15 m of edge E17-E16 is 0.14 m outside AB's side face,
  so that end edge is walled (inside AB, hidden) to avoid a slit [measured on the models].
- No piers are modelled (none seen; the roof shadow is unbroken) [inferred].

## Faces

- Cream fascia over a window ribbon, as CHE's half [inferred there; only the roof is seen].
- Roof: gravel [seen Esri].

## How z = 0 is set

The viewer stands every model at `baseY(code)` (viewer/src/main.ts): the building's ground-floor
height from `data/terrain.json` `buildings`, or, for codes not in that table (all `BR_*`), the
terrain height at the model origin (viewer/src/map/terrain.ts `y()`, 16 m grid). So in this model
z = 0 is the viewer terrain at the origin, `G0` in build.py (a port of `y()`), and every
neighbour level is converted with that neighbour's own base: z = base(code) + z_local - G0.
The deck therefore meets the neighbour floors exactly as the viewer draws them. If
`data/terrain.json` is regenerated, rebuild this model (build.py reads it at build time).
