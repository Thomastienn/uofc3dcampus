# TI reference pack

Taylor Institute for Teaching and Learning, University of Calgary (opened April 2016) on the
former Nickle Arts Museum site. Design architect Diamond Schmitt Architects, architect of record
Gibbs Gage. Two storeys, about 4 000 m2. No renovation found since 2016; the June 2026 UC
Geospatial photo spheres show the same building as the 2016-2019 photos.

Marks: **[seen]** = visible in a listed photo or Street View pano (date given). **[plan]** = read
from `plans/`. **[lidar]** = NRCan HRDEM 1 m LiDAR (2020). **[sat]** = Esri World Imagery.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/539325876
(51.0790203, -114.1312733). z = 0 = ground floor = LiDAR datum + 0.4 m (1113.01 m asl, NE ground);
the SW plaza is 0.2-0.4 m lower, the street west of it ~0.9 m lower [lidar]. `build.py` also uses
(u, n): u along the spine at 31 deg north of east (grows ENE), n across it (grows NNW).

## Sources

| Ref | Date | View | Use |
|---|---|---|---|
| ref1_east.jpg (Commons, CC BY-SA) | ~2016 | NE end, dusk | fitted camera, rms 2.7 px |
| ref2_sw.jpg, ref3_sw_near.jpg (KartaView, CC BY-SA) | 2017-03-18 | SW end from the street | fitted camera (ref2), rms 3.1 px |
| view_only/sv/sv_sw_2024.png (Google Street View) | Jun 2024 | SW end from Collegiate Blvd | sv_cam, matches within ~10 px |
| view_only/sv/sv_n_2026.png (UC Geospatial sphere) | Jun 2026 | NW face, frontal | window rhythm, panel shades |
| view_only/sv/sv_w_2026.png (UC Geospatial sphere) | Jun 2026 | NW wing fins, NW block SW face | fins, glass behind them |
| view_only/sv/sv_se_2026.png (UC Geospatial sphere) | Jun 2026 | SE face, behind trees | upper storey panels and slot windows |
| view_only/sv/sv_ne_entry_2019.png (Choose UCalgary sphere) | Jul 2019 | NE entrance, NW block NE face | light accent bars, narrow windows, wood jamb |
| view_only/sv_NE*, sv_SW*, sv_SE*, sv_NW* (UC Geospatial spheres, refs/view_only/SHOTS.md) | May-Jul 2026 | entrances A, B, SE steps, NW face | entrances below |
| view_only/lidar.* | 2020 | roofs | every roof height |
| view_only/vo_esri_z20.png | current Esri | roof | roof layout, skylight, penthouse |

Street View worked through agent-browser only in headed mode (headless rendered black). The
UC Geospatial sphere positions are approximate: the sv_n / sv_w cameras do not line up (shown
too close), so they were used by eye only.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | F02 plan outline in (u, n); plan/OSM IoU 0.878 | [plan] |
| Glass box | u -27.9..40.7, n 7.6..17.6, soffit 5.2, roof 14.3, coping 14.6 | [plan] [lidar 14.7 - 0.4], soffit [seen ref1/ref2 fits] |
| NW block | u -11.2..24.0, n 17.65..36.2, SW wing u -20.8..-11.2 to n 24.9; roof 11.1, parapet 11.5 | [plan] [lidar 11.5] |
| SE block SW strip | u -11..-3.3, roof 10.3, parapet 10.7; 1.7 m notch in the SW face | [lidar 10.7] [plan] |
| SE block raised middle | u -3.4..16.5, roof 13.1, parapet 13.5; juts 0.9 m out of the SE face | [lidar 13.5] [plan] |
| SE block NE strip | u 16.4..30.3, roof 11.1, parapet 11.5 | [lidar 11.5] |
| Clerestory | ribbon windows on the middle's SW and NE faces above the low roofs | [seen ref2], NE [sat] |
| Linear skylight | along n at u ~6.5 on the raised middle | [sat] |
| Penthouse | stair/lift, u 15.5..22.5, n 18.6..24.4, top 12.5 | [lidar 12.4-13.0] [plan stair + lift] |
| Rooftop units | three small boxes | [inferred] from small roof marks [sat] |
| Spine ground storey | storefront at u -19.1 (head 3.7) and u 27.8 (to the soffit) | [plan F01] [seen ref1, ref2, sv_sw] |
| SW soffit | wood, sloping from the box end (z 5.2) down to the entrance head (3.7) | [seen ref2, sv_sw] |
| NE soffit | flat, light, at 5.2 | [seen ref1] |

## Faces

- **Cladding**: vertical metal panel strips ~1.2 m wide in four mixed warm grey-taupe shades,
  short light accent bars on solid strips [seen all]. Windows recessed in one- or two-strip
  columns, ground row 0.5-4.5, upper row 6.2 to 1.3 below the parapet top [seen sv_n, ref1];
  the column positions are random within the measured share per face [inferred positions].
- **NW face** (NW block): ~35 % glass ground, ~45 % upper [seen sv_n 2026].
- **NE faces** (SE block, NW block): ~50 % glass [seen ref1, sv_ne 2019].
- **SW faces**: SE block SW face and NW block SW end mostly solid, 10-15 % glass [seen ref2, sv_w];
  NW wing SW face is dark glass behind 11 bronze fins 0.6 m deep [seen sv_w 2026, ref2].
- **SE faces**: ~30 % glass, raised middle with a third window row under its parapet
  [seen sv_se 2026 through trees; rhythm inferred].
- **Glass box**: pale green-grey reflective glass, mullions ~1.65 m, three rows, light frame [seen].

## Known gaps

- Window positions per face are not mapped one by one (only the share per face).
- The curved/swept wood soffit at the SW entrance is a flat slope here.
- The small lower roof strip between the raised middle and the box (lidar ~12.5 at n 4-7) is
  folded into the raised middle.
- Grade: the render ground is flat at z 0; the SW plaza and street are lower (ref2 camera lifted 1 m).

## Entrances (2026-12 pass)

OSM nodes: A (18.7, 26.2) main, double, level 0 (NE spine end); B (-24.9, 1.3) main, hinged,
434 Collegiate Blvd NW (SW spine end); C (35.9, -33.7) is 27 m off the footprint, not TI, not modelled.

| Item | Model | Mark |
|---|---|---|
| A: NE spine end, n ~12.8; double leaf (gold-brown frame), sidelights, thin transom, glazed screen to the soffit, 2 rust-red posts leaning in, level concrete, no steps/ramp/canopy | `ak.entrance` doors=2, recess 1.0, head 2.4, top = soffit; frame cf_mullion_bronze, dark glass, posts cedar tinted red | [seen sv NE 2026-05, commons ref1_east] |
| A: exact leaf width, sidelight pane count, post lean angle | 0.95 m leaves, 3.6 m opening | [inferred] |
| B: SW spine end under the sloped wood soffit, door pair, level | `ak.entrance` doors=2, head 2.4, top 3.7, n 13.9 (OSM B) | [seen sv SW 2026-06] |
| B: 2 leaves vs OSM hinged | 2 leaves | [inferred], photos not conclusive |
| NW block NE face: narrow plain grey single door ~6 m from A | opaque panel leaf 0.9 m, u 24 n 19.6 | [seen sv NE 2026-05], exact n [inferred] |
| SE block SW strip, SE face: flush grey panel leaf, 3 concrete steps to a landing, no rail | steps z 0 to 0.5, leaf u -7.2 | [seen sv SE 2026-05], u and "working door" [inferred] |
| Blank grey leaf on the SE block SW face (sv_SW) | taken as the same leaf, not modelled twice | [inferred] |
| Panel wall: varied widths, grey-bronze shades, light bands | vertical strips, 4 shades, light bars; base colour darkened | [seen sv NE/NW 2026] |
| SE block panels look horizontal-lap in sv_SE | kept as vertical strips | [seen], not modelled |
| Roof details, door hardware | none | [inferred] |

Cameras: `sv_nedoor` (pano 51.0793784,-114.1307858, 239h, 30y) and `sv_swdoor` (pano 51.0788458,-114.131603,
345h, 30y) render to renders/view_only/ and were compared with sv_NEdoor_z / sv_SWdoor_z2.
