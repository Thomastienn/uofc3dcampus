# MTH reference pack

Mathison Hall, Haskayne School of Business, University of Calgary (opened January 2023).
Architects: Diamond Schmitt Architects with GGA (Gibbs Gage) Architects. Four storeys,
~10 000 m². Envelope: terracotta rainscreen, high-performance glazing, metal fins.
Attached to Scurfield Hall (SH) at its north end.

Marks: **[seen]** = visible in a listed photo (all view-only, see `../refs/SOURCES.md`).
**[plan]** = read from the UCalgary floor plans. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/990520245
(51.0767346, -114.1246649). `build.py` works in a local frame: a = along the long axis
(N -> S, unit (0.4904, -0.8714)), e = across it (W -> E, unit (0.8714, 0.4904)).
Footprint: a -42..32.5, e -24.6..22.3 (about 74 x 47 m).

## Photos

No committable photo exists (Commons, Flickr pages and press searched). All references are
view-only: DSAI architect photos (E, SE, W, W detail), Education Snapshots, Construction
Canada, Esri satellite (roof). `renders/view_only/cmp_vo_se.jpg` compares the SE dusk photo.

## Plans and placement

- `data/MTH.json` has 4 raster plan pages (F1-F4) but no entry in `data/layout.json`, so
  `extract_plans.py` produced only the OSM outline (no IoU). The rasters were read by eye only.
- The satellite image matches the OSM ring well (no offset seen). Footprint = OSM.
- Plans [plan]: F1 east wall lies ~2.5 m inside the F3-F4 east face (colonnade); F2 east wall
  is a sawtooth glazing line under the box; F4 fills the whole footprint; stair cores at the
  NW and SW corners.

## Massing

| Item | Value | Mark |
|---|---|---|
| Storeys | 4 (F1 0-4.5, F2 4.5-8.6, F3 8.6-12.9, F4 12.9-17.2 m) | count [seen]; heights [inferred] from photo proportions |
| Roof / parapet | flat, 17.2 m, parapet to 18.2 m | [seen] satellite; height [inferred] |
| F3-F4 box | full OSM footprint, overhangs the east side and the SE corner | [seen] E, SE photos |
| East colonnade | F1-F2 recessed 3.7 m (e = 18.5) along the full east face; white columns every 9 m | [seen] E, SE; full length [inferred] at the north end |
| SE overhang | F1-F2 recessed to a = 28.6 under the SE part of the box (e 8-22) | [seen] SE |
| West ground recess | F1 recessed 1.5 m, posts every 9 m | [seen] W (depth [inferred]) |
| SW tower | OSM bump a 28-32.5, e -17.7..-7, full height, dark terracotta | [seen] SE |
| Atrium monitors | 5 clerestory boxes, 9.2 x 8 m, 2.4 m above roof, along the centre | [seen] satellite; height [inferred] |
| Link to SH | not modelled: the OSM ring already runs up to SH | [seen] satellite |

## Faces and tiles

| Face | Tile | Mark |
|---|---|---|
| E F3-F4, SE box | `curtain_grey` x 0.6 (dark glass, dark fins) | [seen] |
| E F1-F2, SE under the box | `glass_pale` | [seen] (F2 sawtooth flattened) |
| Soffit under the box | `neutral` tinted timber | [seen] |
| W F2-F4 | `curtain_bronze` (gold angled fins + glass) | [seen] |
| W F1 | `glass_pale` x 0.9 | [seen] |
| S curtain section (e -7..8) | `glass_pale`, 4 storeys | [seen] |
| SW tower, N dark parts | `metal_panel_h` x (0.27, 0.25, 0.24) for dark terracotta | tower [seen]; N [inferred] (NW dark block [seen] in W photo) |
| N main face (e -3.5..14) | `glass_pale` | [inferred] |
| SW short wall west of the tower | `curtain_bronze` | [inferred] |
| Parapet | `grey_dark` swatch | [inferred] |

## Missing trim tiles (faked)

- Dark terracotta rainscreen: `metal_panel_h` darkened by vertex colour.
- Angled gold fin facade (W): `curtain_bronze` (flat; no fin depth).
- Dark vertical-fin glass box (E): `curtain_grey` darkened; fins are not modelled.
- Timber soffit: `neutral` tinted warm.
