# BR_BI_ST reference pack

Enclosed pedway (corridor 103Z) from Science Theatres (ST) to Biological Sciences (BI). OSM
way/35961877: building=bridge, building:min_level=1, building:levels=2, min_height=8, layer=2.

## Sources

| File | Source | Licence | Shows |
|---|---|---|---|
| ../refs/view_only/vo_esri_sat.jpg, vo_esri_sat_zoom.jpg | Esri World Imagery, 90 m and 44 m squares | proprietary, view only | Roof bar ST-BI with a raised edge and a joint, its shadow, the service lane passing under it |
| refpack/osm.json | OpenStreetMap way/35961877 | ODbL | Footprint |
| UCalgary detour notice CMR220018 (2023, PDF) | live-ucalgary.ucalgary.ca | read only | "BI Floor 01 ... through pedway 103Z" |

No ground photo found (ST REFS: ST is screened by trees; Commons geosearch 200 m finds only
interiors of other buildings).

## Massing

- Footprint = OSM ring: 12 m W leg from the ST E wall, a bend, then 45 m ENE to the BI SW wall,
  4.8-5.2 m wide [osm, seen Esri]. Both OSM ends lie on the neighbour walls (rays on ST.glb /
  BI.glb hit within 0.1 m); each end runs 0.15 m on. Ends open.
- Deck = BI 01 (z 0 in BI frame) [web notice]. ST end: ST 01 is 0.6 m lower in the viewer
  (base -3.2 vs -2.6), so the deck meets the ST wall 0.6 m above ST 01 [inferred]; one storey,
  ribbon glazing 3.8 m, fascia to 4.2 m [inferred]. Base wall runs down to 0.3 m under the ST pad.
- **Real height differs.** The Esri image shows a service lane passing under the bar, and the
  1 m DTM gives 1106.0-1106.8 m ASL along it, while BI 01 is 1110.8 m (BI REFS): the real deck is
  about 4 m over the lane. The viewer stands BI on its low S-corner grade (base -2.6 = 1106.7 m),
  so a deck at BI 01 lands at grade. This model follows the viewer floors, so it reads as a
  corridor at grade. ST REFS assumed a tunnel; the Esri roof and shadow and OSM say bridge.
- OSM min_height 8 is not used: it fits neither the DTM nor BI 01 [inferred].

## Faces

- Knee wall, strip glazing, cream fascia (`ribbon_window`, `cream_precast`), beige to match
  BI and ST [inferred: no wall seen]. Roof gravel with a raised edge [seen Esri].

## How z = 0 is set

The viewer stands every model at `baseY(code)` (viewer/src/main.ts): the building's ground-floor
height from `data/terrain.json` `buildings`, or, for codes not in that table (all `BR_*`), the
terrain height at the model origin (viewer/src/map/terrain.ts `y()`, 16 m grid). So in this model
z = 0 is the viewer terrain at the origin, `G0` in build.py (a port of `y()`), and every
neighbour level is converted with that neighbour's own base: z = base(code) + z_local - G0.
The deck therefore meets the neighbour floors exactly as the viewer draws them. If
`data/terrain.json` is regenerated, rebuild this model (build.py reads it at build time).
