# IH: International House, reference pack (archkit remodel)

No floor plan exists in `data/`. Footprint: OSM way/273190755 (`refpack/osm.json`), tags `height=23`.
Origin: vertex mean of the OSM ring; z = 0 is the viewer's ground at the origin.

## Sources (view only unless said; refs/view_only/SHOTS.md has the URLs)

| Short name | What | Date |
|---|---|---|
| ext | `ucal_ext_2026-10.jpg`, UCalgary residence page: north face, corner stair, west wing. Camera fitted (VIEWS `ext`) | uploaded Oct 2026 |
| sv_SE | `sv_SE_h250, h290, h340, h20_2023-05.png`, Google Street View on University Gate: south-east faces, main entrance, low part | May 2023 |
| ih_n | `sv_ih_n, ih_n2, ih_n3_2026.jpg`, Street View by UC Geospatial: north faces, west end | 2026 |
| aerial | City of Calgary / EagleView, 9 cm a pixel; tall parts lean about 6 m west in it | Sep 2026 |
| lidar | NRCan HRDEM 1 m; datum 1108.27 m, z = 0 is datum + 0.7 | 2020 |
| mapillary | committed in refs/, CC BY-SA 4.0: north-east piers, glass ribbon | Aug 2019 |

## Massing

| Part | Value | Status |
|---|---|---|
| High roof: strip 9.2 m wide along the south-east side, and the west wing | 22.7 (22.4 at the eave, 22.9 inside) | [lidar] [aerial] |
| Low roof: north strip and centre | 21.7 | [lidar] [aerial] |
| Plant room, about 6.5 x 3.6 m | 23.6 | [lidar] [aerial] |
| Courtyard part west of the south wing | 7.7; LiDAR shows a flat 8.4 m roof, not tree crowns as noted before | [lidar] [aerial] |
| Low triangle at the south end | roof 4.5, fascia to 4.9 | [lidar] [seen sv_SE] |
| Glazed link to the Dining Centre | 3.0, to match the DC model's half | place [aerial], glass [inferred] |
| Upper floors start at 3.45; window sills at 5.1 + 2.78 k | | [seen sv_SE], measured from the pano |

Walls stay on the OSM outline: pano bearings to the corners and the door agree with it within about 1 m. The LiDAR edge lies
1-2.5 m further out on the south sides (1 m cells). The viewer's 16 m terrain drops to about -1.8 along the west and south
sides, so walls go down to -2.03.

## Facades

| Part | Status |
|---|---|
| Five colour rows on every long face: 3 yellow, 2 orange, orange shifted about half a bay; bay 6.4 m, panel 2.5 m in three sheets | [seen ext, sv_SE, ih_n] |
| Window: wide pane, white casement, slate pier, white casement, wide pane | [seen ext] |
| South-east spandrels stand out, soffit slopes back over the windows below; level 7 a glass ribbon under a deep white eave; white end slabs | [seen sv_SE] |
| North spandrels are flat, with a ledge under each window row whose soffit slopes back; level 7 dark slate-blue cladding with ribbon windows | [seen ext, ih_n2]; ribbon lengths on the north-east wing [inferred] |
| Glass stair strips: curved one on the south-east side, 2.1 m one in the north corner, slate band per floor | [seen sv_SE, ih_n] |
| Ground floor: glass to the ground with one transom, blank walls of stacked grey-brown stone, 0.8 m plinth near the corners, set back under the upper floors | [seen ext, ih_n, sv_SE, mapillary] |
| Open ground floor at the north-east end, pale piers, some leaning | [seen sv_SE, ih_n3, mapillary]; pier positions [inferred] |
| Open ground floor of the west wing: 3 pairs of dark columns, steps with rails, slate core with a glass door | [seen ih_n2]; depth and step count [inferred] |
| West end wall: dark cladding | [seen ih_n2]; no windows seen |
| North-east end wall: dark cladding, one window per floor | [seen aerial, mapillary]; window size [inferred] |
| West wing south face: south-east pattern | [inferred]; the white roof edge is in the aerial |
| Courtyard faces (from level 3 up): north pattern | [inferred] |
| South end wall: one window per floor | [inferred], kept from the older model |
| West face of the south wing below the courtyard corner, courtyard part's walls | [inferred], plain |

## Entrances (OSM positions from data/osm_paths.json; node ids unavailable, Overpass blocked)

| Entrance | Position | Status |
|---|---|---|
| Main, south-east face | OSM entrance=main (27.0, 8.8), the pano bearing agrees | [seen sv_SE May 2023]: white frame, four sliding glass panels with a rail at half height, 17.7 m canopy hung on rods, stacked stone beside it |
| North pair | OSM entrance=main door=hinged (-1.9, 7.1); wall u 46.2-48.3 | [seen ih_n, ih_n2 2026]: white frame in the glass, no canopy |
| North single door | wall u 28.1-29.3 | [seen ext, ih_n 2026] |
| Glass door in the west slate core | u 24.4-25.6 of the west wing, drawn flat | [seen ih_n2 2026] |
| Not modelled | entrance=emergency (-10.1,-23.5), (-20.2, 8.8), (-20.3,-10.3); entrance=yes (-22.7,-6.2) on the Dining Centre link, (-38.3,-1.4), (-32.9, 32.0); 2x entrance=main at (-56.9,-0.3), (-60.7,-2.5), another building | private or off the footprint |

No name band on the wall: the name is on a low sign in front (not part of this model).

## What changed on 2026-12-21

Compared with the 2026-12-10 model: two roof heights instead of one flat roof; courtyard part 7.7 m instead of six storeys;
5 colour rows and a level-7 storey instead of 6 colour rows; sloped ledges and spandrels; stair strips at both corners;
glass and slate ground floor, open at the north-east end and under the west wing; main entrance and canopy as photographed.

Second round, same day: the main door has the wide white frame and four panels of the May 2023 Street View; the blank ground-floor
walls beside it and at the north-east (ext, Oct 2026) are stacked stone, the cross wall between them [inferred]; the glass wall of
the west wing's open ground floor faced the wrong way and was invisible in the app; the far tier keeps the dark ground-floor glass.
