# MT reference pack

MacKimmie Tower, University of Calgary (420 Campus Lane NW). 1972 concrete library tower,
deep-retrofitted 2017-2019 by DIALOG (climate engineer Transsolar, facade engineer Knippers
Helbig, contractor Bird): structure kept, two floors added (16 storeys), re-clad in a double
skin whose outer layer is pleated blue glass ~1.2 m in front of the inner window wall, PV on the
roof. Net-zero-carbon certified. Part of the MacKimmie Complex with Hunter Student Commons (HNSC,
2022), whose SSE wing abuts the tower's NW face. No renovation since 2019 was found; the July 2026
Street View panoramas show the same skin.

Marks: **[seen]** = visible in a listed photo or panorama, **[lidar]** = NRCan HRDEM 1 m (2020),
**[sat]** = Esri World Imagery, **[plan]** = UCalgary floor plans, **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973052
(51.0774957, -114.1289058). Tower axes rotated 29.8 deg (u along the NW/SE faces, v across).
z = 0 = LiDAR datum (1106.44 m) + 2.0 m = 1108.44 m, the ground on the E, S and W sides.

## Remodel 2026-12-21: what changed

Two Street View cameras were fitted to the pier edges (`vo_NE` and `vo_S_zoom` in build.py); they agree on the pier
grid, and the skin rows were measured with them. This section wins over older rows in the tables below.

| Item | Value | Mark |
|---|---|---|
| Skin surface | flat clear glass lights 1.67 m wide that lean one light width per storey; at the round corners they fold into long triangles | [seen sv26_NE Jun 2026, sv_S_zoom Sep 2026] |
| Awning windows | one per light, as wide as the light, 0.75 m high, white frame, foot open 0.28 m; neighbouring lights 0.95 m out of step, so two rows per storey; one row at the lowest storey and one under the rim | [seen sv26_NE, sv26_svC Jun 2026]; opening by eye |
| Storey, first window row | 3.94 m; foot at 7.0 | [fitted sv26_NE], was 3.9 from 5.0 |
| Skin colour | neutral blue-grey `cf_glass_clear`, tinted | [seen sv26_NE, sv26_svC] |
| Skirt | clear green lights 3.9-5.0, no windows | [seen sv_S_zoom, sv26_NE] |
| Piers | 6 per face, 1.15 wide x 1.85 deep, pitch 6.3, front 0.25 behind the skin | [fitted sv26_NE, sv_S_zoom] on NE, SE, SW; NW [inferred] |
| Glazing | 2.4 m behind the skin (NE 3.5), on a low kerb, small top lights | [seen sv_S_zoom, sv26_NE] |
| Plinth | porch floor 0.47 above the plaza; three risers along SE and NE and across the S corner, with handrails there | [seen sv_S_zoom, sv26_NE]; down into the W well [inferred] |
| Top corner radii | 10 m at all four | [aerial Sep 2026] |
| Roof | 17 rows of black PV on a white frame over a pale grey deck; ring of PV with white cross frames on the rim; white penthouse 3.6 x 15 m; plant unit E of it; crane on the SE walkway | [aerial Sep 2026], heights [lidar] |
| NW bulkhead | removed: not there | [aerial Sep 2026] |

SW face above the ground storey and the NW face over HNSC: same skin as the other two faces [inferred; their edges are
seen in sv_S_zoom and sv26_svA].
SE door: kept from the earlier model, but sv_S_zoom shows fixed glass in that bay and an open porch one bay further E,
so the real door is probably in that porch.

## Sources (dates)

| Source | Date | Shows |
|---|---|---|
| Street View `svC` (UC Geospatial pano 51.0763055,-114.1279817, h 330, vfov 45) | Jul 2026 | SE face head-on from the SSE, ~150 m; upper 2/3 above a brick building |
| Street View `svA` (pano 51.0786229,-114.1280758, h 190, vfov 75) | Jul 2026 | NE face and N corner from the NNE, HNSC in front |
| Street View `svN`, `svSE` | Jul 2026 / Sep 2026 | from the NW behind HNSC; SE corner top over a brick building |
| UCalgary hero photo (`vo_fac_hero_048`) | May 2023 | NE + SE faces from the E plaza, ground storey |
| Knippers Helbig `142621`, `142631` | ~2019 | long lens from the ENE (top silhouette); corner close-up (pleat geometry) |
| NRCan HRDEM DSM/DTM | 2020 | every height; a construction crane (HNSC) covers the W corner |
| Esri World Imagery z19/z20 | undated (post-2022, HNSC built) | roof: rim PV ring, walkway, PV field, white penthouse |

Street View worked through `agent-browser` (Google Maps `map_action=pano`); campus coverage is
UC Geospatial walking panoramas, none on the E plaza or the SW side.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | rounded square 40.0 x 39.7 m on OSM way/4973052, corner radius 3.5 m | [plan, OSM] |
| Skin top (rim) | 65.8 | [lidar 65.5-65.9 on all sides] |
| Roof deck / walkway | 63.6 | [lidar 63.3-64.0] |
| PV field | 66.9-67.3 | [lidar 67.3] |
| Penthouse | top 69.0, white | [lidar 69.0] |

## Facades

- **NW face / HNSC**: HNSC's wing covers u -10.4..11.9 up to 20.5 m (models/HNSC). The skin starts
  at 20.6 there; a dark recessed wall 2.5 m behind the skin line fills the gap [inferred].

## Known gaps

- No free-licence photo exists of the re-clad tower (see `../refs/SOURCES.md`).
- Plans (`plans/`, all `raster_only`, placed on OSM) only confirm the footprint and 16 floors.

## Entrances (ak.entrance)

Photos: Street View Sep 2026 `sv_S_zoom`, `sv_S_door`, Jun 2026 `sv26_NE` (view-only).

| Item | Mark |
|---|---|
| SE door (`se_entrance`): dark double door in the bay beside the S corner, near OSM node (7.0, -34.2) entrance=yes | [inferred], see the note on the porch above |
| Three risers of 0.15 m | [seen sv_S_zoom, sv26_NE]; tread depth [inferred] |
| NE main entrance (`ne_entrance`): 2 leaves, sidelights, transom, covered walk | [inferred]: sv26_NE shows dark glass there, no leaf can be read |
| OSM nodes (-6.5, 35.5), (45.9, -18.5), (-27.0, 24.9) main (HNSC) | not on the tower, not modelled |

Old Commons photos (2007, 2013) are the tower before the re-cladding, not used for the current look.
