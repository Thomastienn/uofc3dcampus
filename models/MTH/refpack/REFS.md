# MTH reference pack

Mathison Hall, Haskayne School of Business, University of Calgary (opened January 2023).
Architects: Diamond Schmitt Architects with GGA (Gibbs Gage) Architects. Four storeys,
~10 000 m². Envelope: terracotta rainscreen, high-performance glazing, metal fins.
Attached to Scurfield Hall (SH) at its north (NNW) end: the OSM link part of the ring meets
SH's long SE face.

Marks: **[seen]** = visible in a listed photo (all view-only, see `../refs/SOURCES.md`).
**[plan]** = read from the UCalgary floor plans. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/990520245
(51.0767346, -114.1246649). `build.py` works in a local frame: a = along the long axis
(N -> S, unit (0.4904, -0.8714)), e = across it (W -> E, unit (0.8714, 0.4904)).
Footprint: a -41.3..32.7, e -24.6..22.3 (about 74 x 47 m). z = 0 = F1 floor = the east plaza.

## Photos

No committable photo exists (Commons, KartaView, web searched; KartaView has 346 frames
within 400 m, all 2016-2018, before construction). All references are view-only:

| Face | Photos |
|---|---|
| E | DSAI East-Exterior-2, Construction Canada TM-F (both frontal), DSAI SE dusk |
| S | Construction Canada TM-1 (frontal), DSAI SE dusk, UCalgary facilities hero (SE) |
| W | DSAI west-exterior (frontal, winter), DSAI west detail, UCalgary 2021 construction photo |
| N | none (faces SH across a 3-8 m gap) |
| Roof | Esri World Imagery, 0.15 m/px |

Comparisons (view-only): `renders/view_only/cmp_vo_se.jpg`, `cmp_vo_e.jpg`, `cmp_vo_w.jpg`.

## Placement

- Esri imagery: the MTH roof matches the OSM ring, and the City of Calgary 3D footprint of
  SH (struct 1371897, independent survey) lies within 1.5 m of SH's OSM rectangle. So this
  tile shows little lean here (the 0.367 m/m east lean measured near HNSC does not apply);
  footprint = OSM, no lean shift.
- City "3D Buildings - Citywide" has no MTH structure (it predates the building), so no
  height from it.
- The OSM link end (a = -42) overlapped SH's SE face by ~7 cm and SH's 0.6 m pilasters by
  ~0.67 m. `clear_sh()` moves those three vertices to 0.65 m off SH's face (5 cm gap to the
  pilasters).
- `data/MTH.json` has 4 raster plan pages (F1-F4) but no entry in `data/layout.json`; the
  rasters were read by eye only (first pass).

## Heights (photo-measured)

The architect photos use shift lenses, so each was fitted as a level camera with a free
vertical principal point and the unknown heights as extra parameters (plan points from OSM).

| Photo | Points | rms px | Parapet top above local ground | Box underside |
|---|---|---|---|---|
| DSAI SE dusk | 11 (tower, box corners, far box end, column) | 8.0 | 15.4 (E ground) | 7.5 |
| TM-F (E, frontal, lens fixed 50 mm) | 10 (box ends, 6 column bases on a 9 m grid) | 1.4 | 15.5 | 7.3 |
| TM-1 (S, frontal) | 11 | 6.7 | 15.1 (box), tower ground 1.8 m lower | 7.3 |
| DSAI W (frontal) | 6 (W face ends, NW block edge) | 0.1 | 19.2 above the W ground | - |

Adopted: storeys Z = 0 / 3.7 / 7.4 / 10.9 / 14.4 (roof), parapet 1.0 to 15.4 [seen].
Ground falls from the E plaza (0) to about -1.9 at the SW tower and -3.8 along the W face;
the walls run down to z = -3.8 (hidden below the viewer's ground on the E side). The W
ground level rests on one photo and is the least certain number here.

## Massing

| Item | Value | Mark |
|---|---|---|
| Storeys | 4 above the E plaza | [seen] |
| Roof / parapet | flat, 14.4 m, parapet to 15.4 m | [seen] satellite + photo fits |
| F3-F4 box | full footprint, overhangs the E colonnade and the SE corner by ~3.5 m | [seen] E, S, SE |
| E colonnade | F1-F2 glazing recessed to e = 18.5; columns at e = 21.4, a = 28.5 - 9k (7) | [seen] E (bays match TM-F to 2 px) |
| SE overhang | F1-F2 recessed to a = 28.6 under the box (e 8-22) | [seen] S, SE |
| W face | flush; gold fins from z -0.9 to the parapet, dark recessed glazing below | [seen] W |
| NW block | terracotta, a < -31.8 on the W face, full height | [seen] W |
| SW tower | OSM bump a 28-32.7, e -17.7..-7, full height, dark terracotta, sign | [seen] S, SE |
| Atrium monitors | 5 north-light sawtooths, 9.5 x 12 m, a -37.5..10, e -2.5..9.5 | plan [seen] satellite; peak 2.6 m above roof [inferred]: not seen over the parapet in any ground photo |
| Rooftop units | 2 boxes at the NW, 2 m tall | [seen] satellite, W photo (beige top) |
| Link to SH | part of the OSM ring, 0.65 m off SH | [seen] satellite |

## Faces and tiles

| Face | Tile | Mark |
|---|---|---|
| E F3-F4, SE box | `curtain_grey` x 0.6 (dark glass, dark fins) | [seen] |
| E F1-F2, SE under the box | `glass_pale` | [seen] (F2 sawtooth flattened) |
| Soffit under the box | `neutral` tinted timber | [seen] |
| W, all storeys | `curtain_bronze` (gold angled fins + glass), below z -0.9 dark `glass_pale` | [seen] |
| S curtain section (e -7..8) | `glass_pale`, 4 storeys | [seen] |
| S glazed strip W of the tower | `glass_blue` | [seen] TM-1 |
| SW tower, NW block | `metal_panel_h` x (0.27, 0.25, 0.24) for dark terracotta | [seen] |
| N faces | terracotta, `glass_pale` in the middle | [inferred] |
| Parapet | `grey_dark` swatch | [inferred] |

## Missing trim tiles (faked)

- Dark terracotta rainscreen: `metal_panel_h` darkened by vertex colour.
- Angled gold fin facade (W): `curtain_bronze` (flat; no fin depth).
- Dark vertical-fin glass box (E): `curtain_grey` darkened; fins are not modelled, and the
  tile reads more horizontal than the real vertical glass/panel rhythm.
- Timber soffit: `neutral` tinted warm.
