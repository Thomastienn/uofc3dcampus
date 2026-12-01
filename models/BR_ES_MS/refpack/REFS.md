# BR_ES_MS reference pack

One-storey enclosed link between Earth Sciences (ES) and Mathematical Sciences (MS) at level 01
of both. OSM way/4973044: building=bridge, building:min_level=1, building:levels=2, layer=2;
indoor footway way/1316801141 (bridge=yes) runs along it.

**MS already models the E half** (models/MS/build.py `link()`, MS frame x -48.0..-33.7,
y 8.7..13.8, storefront to z 5.0). This model is only the W half, from that end to the ES wall.

## Sources

| File | Source | Licence | Shows |
|---|---|---|---|
| ../refs/view_only/vo_esri_sat.jpg | Esri World Imagery, 50 m square | proprietary, view only | Light roof bar ES-MS, service drive and parked cars passing under it |
| refpack/osm.json | OpenStreetMap ways 4973044, 1316801141 | ODbL | Footprint |

No free or view-only ground photo of the link was found (Commons geosearch 200 m, web search).

## Massing

- Plan: MS half's y range (5.1 m wide; OSM 5.3 m) [osm, MS]; from the MS half's W end (MS frame
  x -48.0, flush, its end wall is then hidden) to 0.1 m inside the ES podium E wall (MS frame
  x -63.16, read off ES.glb) [measured on the models]. W end and E end open.
- ES's 2 m deep E vestibule (ES model, z 0..3.6 in ES frame) sits inside the W end of the link;
  its sides stand 0.4-0.8 m proud of the link walls below z 1.2 [ES model].
- Deck = MS 01 = ES 01 (viewer bases -2.7 / -2.8: 0.1 m step, hidden) [plan: MS F01 room 1082].
  Roof = MS Z_LINK 5.0, so both halves share one roof line [MS, inferred]. Walls run 0.8 m below
  the deck into the viewer ground.
- Real ground: the Esri image shows a service drive and parked cars passing under the link,
  and the 1 m DTM gives 1106.2-1106.4 m ASL under it, about 4 m below MS 01 (1110.4 m, MS REFS).
  In the viewer MS and ES stand on their low (W) grade, so the link is drawn at grade, like MS's
  own half. Raising it needs MS and ES raised first.

## Faces

- Long faces: storefront glazing deck to roof, pink-beige precast base, as MS's half [inferred].
- Roof: gravel, MS roof tint; light in the Esri image [seen Esri].

## How z = 0 is set

The viewer stands every model at `baseY(code)` (viewer/src/main.ts): the building's ground-floor
height from `data/terrain.json` `buildings`, or, for codes not in that table (all `BR_*`), the
terrain height at the model origin (viewer/src/map/terrain.ts `y()`, 16 m grid). So in this model
z = 0 is the viewer terrain at the origin, `G0` in build.py (a port of `y()`), and every
neighbour level is converted with that neighbour's own base: z = base(code) + z_local - G0.
The deck therefore meets the neighbour floors exactly as the viewer draws them. If
`data/terrain.json` is regenerated, rebuild this model (build.py reads it at build time).
