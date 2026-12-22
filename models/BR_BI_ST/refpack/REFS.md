# BR_BI_ST reference pack

Enclosed pedway (corridor 103Z) from Science Theatres (ST) to Biological Sciences (BI). OSM
way/35961877: building=bridge, building:min_level=1, building:levels=2, min_height=8, layer=2.

## Sources

| File | Source | Licence | Shows |
|---|---|---|---|
| ../refs/view_only/vo_esri_sat.jpg, vo_esri_sat_zoom.jpg | Esri World Imagery, 90 m and 44 m squares | proprietary, view only | Roof bar ST-BI with a raised edge and a joint, its shadow, the service lane passing under it |
| ../../ST/refs/view_only/sv_E.png (Street View, 51.0794072,-114.1264176 h302) | Google, Jun 2026 | view only | ST end from the S: portal at the bend, dark soffit panels between pale ribs, pale deck band, taupe posts |
| ../../BI/refs/view_only/sv_sw_s.png (Street View, 51.0794181,-114.1260358 h20) | Google, Jul 2026 | view only | BI end from the S: portal near BI, glazing, stepped roof edge |
| data/ref/pictometry_2026 z20 | City aerial, Sep 2026 | view only | Tan roof, two cross joints |
| Google Street View May 2023, 51.07932,-114.12644 heading 330 | Google | view only | Pedway raised on light concrete columns over the plaza/service lane, light concrete deck band, dark-framed glazing, dark fascia |
| refpack/osm.json | OpenStreetMap way/35961877 | ODbL | Footprint |
| UCalgary detour notice CMR220018 (2023, PDF) | live-ucalgary.ucalgary.ca | read only | "BI Floor 01 ... through pedway 103Z" |


## Massing

- Footprint = OSM ring: 12 m W leg from the ST E wall, a bend, then 45 m ENE to the BI SW wall,
  4.8-5.2 m wide [osm, seen Esri]. Both ends run 0.15 m into the walls, open.
- Deck = BI F01 as the viewer draws it (layout.json) [web notice: pedway 103Z, BI floor 01]. ST F01
  is 0.7 m higher in the viewer: step hidden in ST [inferred].
- Raised on portals [seen]. Deck-relative levels from sv_sw_s (Jul 2026, camera fitted on the BI window rows): band
  0.85, glazing 3.0, roof edge 0.5 m: soffit -0.5, band top +0.33, glazing head +3.2, roof +3.7.
  The real deck stands 1 to 1.5 m higher against the BI rows and ~5 m over the lane; here it stays on BI F01, the
  floor the viewer draws and routes on, so the clear height is 2.7-3.2 m.
- Portals: posts 0.5 m square with a cross beam 0.55 m deep, at the bend [seen sv_E, Jun 2026], 3 m from the BI wall
  [seen sv_sw_s, Jul 2026, by rays from the fitted camera] and 19 m from the bend [seen SV May 2023 only].
- OSM min_height 8 is not used: it fits neither the DTM nor BI 01 [inferred].

## Faces

- Pale cream deck band; taupe posts 0.2 m wide every 2 m; brown-tinted glass; low roof edge in two tan courses; dark
  soffit panels between pale ribs every 4 m [seen sv_E, sv_sw_s, 2026]. N face not seen since 2020: same [inferred].
  Tan roof [seen aerial Sep 2026].

## How z = 0 is set

The viewer stands every model at `baseY(code)` (viewer/src/main.ts): the building's ground-floor
height from `data/terrain.json` `buildings`, or, for codes not in that table (all `BR_*`), the
terrain height at the model origin (viewer/src/map/ground/terrain.ts `y()`, 16 m grid). So in this model
z = 0 is the viewer terrain at the origin, `G0` in build.py (a port of `y()`), and every
neighbour level is converted with that neighbour's own base: z = base(code) + z_local - G0.
The deck therefore meets the neighbour floors exactly as the viewer draws them. If
`data/terrain.json` is regenerated, rebuild this model (build.py reads it at build time).
