# BR_ES_MS reference pack

One-storey enclosed link between Earth Sciences (ES) and Mathematical Sciences (MS) at level 01
of both. OSM way/4973044: building=bridge, building:min_level=1, building:levels=2, layer=2;
indoor footway way/1316801141 (bridge=yes) runs along it.

The whole link, from 0.1 m inside the ES podium E wall to 0.1 m inside the MS W wall (MS no
longer models a half). Frame and helpers: models/_tools/bridgekit.py.

## Sources

| File | Source | Licence | Shows |
|---|---|---|---|
| ../refs/view_only/vo_esri_sat.jpg | Esri World Imagery, 50 m square | proprietary, view only | Light roof bar ES-MS, service drive and parked cars passing under it |
| Google Street View May 2023, 51.08031,-114.12854 heading 180 | Google | view only | Raised link on square concrete posts over Campus Pl NW, "CLEARANCE 4.0 m" sign, light concrete deck band, dark-framed glazing, dark fascia |
| refpack/osm.json | OpenStreetMap ways 4973044, 1316801141 | ODbL | Footprint |

No free or view-only ground photo of the link was found (Commons geosearch 200 m, web search).

## Massing

- Plan: MS frame y 8.7..13.8 (OSM 5.3 m wide), x -63.26 (ES podium E wall, read off ES.glb) to
  -33.49 (MS W wall) [osm, measured on the models]. Both ends open.
- Deck = MS F01 as the viewer draws it (layout.json); ES 01 is 0.1 m higher (step hidden in ES)
  [plan: MS F01 room 1082].
- Raised over Campus Pl NW: soffit 0.5 m under the deck, about 4 m over the road ("CLEARANCE
  4.0 m" sign) [seen SV]; deck band to +0.35, glazing to +2.8, dark fascia to +3.4 [seen SV,
  proportions]. Viewer terrain (16 m grid) gives 2.4-3.9 m clear at the posts.
- Square concrete posts (0.6 m) either side of the lane under both faces [seen SV].

## Faces

- Light concrete deck band, dark glazing in black frames (2 m bays), dark fascia, gravel roof
  [seen SV; roof seen Esri]. In 2023 several bays were boarded with plywood: drawn as glass.

## How z = 0 is set

The viewer stands every model at `baseY(code)` (viewer/src/main.ts): the building's ground-floor
height from `data/terrain.json` `buildings`, or, for codes not in that table (all `BR_*`), the
terrain height at the model origin (viewer/src/map/ground/terrain.ts `y()`, 16 m grid). So in this model
z = 0 is the viewer terrain at the origin, `G0` in build.py (a port of `y()`), and every
neighbour level is converted with that neighbour's own base: z = base(code) + z_local - G0.
The deck therefore meets the neighbour floors exactly as the viewer draws them. If
`data/terrain.json` is regenerated, rebuild this model (build.py reads it at build time).

## Roof 2026-12-21

Smooth pale grey-beige roof with three raised light joints (MS frame x -55.9, -48.6, -37.7), was gravel. [seen City aerial 2026-09,
local/remodel/aerial_2026/ES.jpg] Glazing, posts and fascia are unchanged: no photo newer than the May 2023 Street View note was found.
