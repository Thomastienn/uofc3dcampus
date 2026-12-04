# BR_BI_ST reference pack

Enclosed pedway (corridor 103Z) from Science Theatres (ST) to Biological Sciences (BI). OSM
way/35961877: building=bridge, building:min_level=1, building:levels=2, min_height=8, layer=2.

## Sources

| File | Source | Licence | Shows |
|---|---|---|---|
| ../refs/view_only/vo_esri_sat.jpg, vo_esri_sat_zoom.jpg | Esri World Imagery, 90 m and 44 m squares | proprietary, view only | Roof bar ST-BI with a raised edge and a joint, its shadow, the service lane passing under it |
| Google Street View May 2023, 51.07932,-114.12644 heading 330 | Google | view only | Pedway raised on light concrete columns over the plaza/service lane, light concrete deck band, dark-framed glazing, dark fascia |
| refpack/osm.json | OpenStreetMap way/35961877 | ODbL | Footprint |
| UCalgary detour notice CMR220018 (2023, PDF) | live-ucalgary.ucalgary.ca | read only | "BI Floor 01 ... through pedway 103Z" |


## Massing

- Footprint = OSM ring: 12 m W leg from the ST E wall, a bend, then 45 m ENE to the BI SW wall,
  4.8-5.2 m wide [osm, seen Esri]. Both ends run 0.15 m into the walls, open.
- Deck = BI F01 as the viewer draws it (layout.json) [web notice: pedway 103Z, BI floor 01]. ST F01
  is 0.7 m higher in the viewer: step hidden in ST [inferred].
- Raised on columns [seen SV]. Deck-relative levels from the SV proportions (band 27 : glazing 85 :
  fascia 20 px, glazing ~2.6 m): soffit -0.5, band top +0.33, glazing head +2.93, roof +3.55.
  Real soffit ~4 m over the lane (DTM 1106.0-1106.8 m vs BI 01 1110.8 m); the 16 m viewer terrain
  gives only 2.6-3.2 m at the columns.
- Columns 0.6 m square: a pair across the deck at the bend and a pair ~18.5 m on, located by
  rays from the SV pano [seen SV]. Columns further toward BI are not seen: left out.
- OSM min_height 8 is not used: it fits neither the DTM nor BI 01 [inferred].

## Faces

- Light concrete deck band, dark glazing in black frames (~2 m bays), dark fascia [seen SV];
  gravel roof with a raised edge [seen Esri].

## How z = 0 is set

The viewer stands every model at `baseY(code)` (viewer/src/main.ts): the building's ground-floor
height from `data/terrain.json` `buildings`, or, for codes not in that table (all `BR_*`), the
terrain height at the model origin (viewer/src/map/ground/terrain.ts `y()`, 16 m grid). So in this model
z = 0 is the viewer terrain at the origin, `G0` in build.py (a port of `y()`), and every
neighbour level is converted with that neighbour's own base: z = base(code) + z_local - G0.
The deck therefore meets the neighbour floors exactly as the viewer draws them. If
`data/terrain.json` is regenerated, rebuild this model (build.py reads it at build time).
